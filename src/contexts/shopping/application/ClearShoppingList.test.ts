import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryShoppingCatalog } from '../infrastructure/InMemoryShoppingCatalog.ts';
import { InMemoryWeekNeedsRepository } from '../infrastructure/InMemoryWeekNeedsRepository.ts';
import { ClearShoppingList } from './ClearShoppingList.ts';
import { GetShoppingList } from './GetShoppingList.ts';
import { ReconcileWeekNeeds } from './ReconcileWeekNeeds.ts';

const currentWeek = '2026-12-14';
const thursday = '2026-12-17';
const saturday = '2026-12-19';
const nextWeek = '2026-12-21';

describe('ClearShoppingList', () => {
  let reconcile: ReconcileWeekNeeds;
  let clearShoppingList: ClearShoppingList;
  let getShoppingList: GetShoppingList;

  beforeEach(() => {
    const catalog = new InMemoryShoppingCatalog({
      Lentejas: ['Cebolla'],
      Tortilla: ['Cebolla', 'Huevos'],
      Arroz: ['Tomate'],
    });
    const needs = new InMemoryWeekNeedsRepository();
    reconcile = new ReconcileWeekNeeds(needs, catalog, { today: () => currentWeek });
    clearShoppingList = new ClearShoppingList(needs);
    getShoppingList = new GetShoppingList(needs, catalog);
  });

  const changeMenu = (week: string, mealsByDate: Record<string, string | null>) =>
    reconcile.run({ week, slots: Object.entries(mealsByDate).map(([date, mealId]) => ({ date, mealId })) });

  const readList = async () =>
    Object.fromEntries((await getShoppingList.run()).map(({ name, meals }) => [name, meals]));

  it('empties the list of every week', async () => {
    await changeMenu(currentWeek, { [thursday]: 'Lentejas' });
    await changeMenu(nextWeek, { [nextWeek]: 'Arroz' });

    await clearShoppingList.run();

    expect(await readList()).toEqual({});
  });

  it('Only new needs after clearing', async () => {
    await changeMenu(currentWeek, { [thursday]: 'Lentejas', [saturday]: 'Arroz' });
    await clearShoppingList.run();

    await changeMenu(currentWeek, { [thursday]: 'Lentejas', [saturday]: 'Tortilla' });

    expect(await readList()).toEqual({ Cebolla: ['Tortilla'], Huevos: ['Tortilla'] });
  });

  it('Cleared meal put back in the same week', async () => {
    await changeMenu(currentWeek, { [thursday]: 'Lentejas' });
    await clearShoppingList.run();
    await changeMenu(currentWeek, { [thursday]: null });

    await changeMenu(currentWeek, { [saturday]: 'Lentejas' });

    expect(await readList()).toEqual({});
  });

  it('Cleared meal needed again in another week', async () => {
    await changeMenu(currentWeek, { [thursday]: 'Lentejas' });
    await clearShoppingList.run();

    await changeMenu(nextWeek, { [nextWeek]: 'Lentejas' });

    expect(await readList()).toEqual({ Cebolla: ['Lentejas'] });
  });
});
