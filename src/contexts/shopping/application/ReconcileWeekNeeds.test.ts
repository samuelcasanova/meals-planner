import { beforeEach, describe, expect, it } from 'vitest';
import { MealMissingFromCatalogError } from '../domain/MealMissingFromCatalogError.ts';
import { InMemoryShoppingCatalog } from '../infrastructure/InMemoryShoppingCatalog.ts';
import { InMemoryWeekNeedsRepository } from '../infrastructure/InMemoryWeekNeedsRepository.ts';
import { GetShoppingList } from './GetShoppingList.ts';
import { ReconcileWeekNeeds } from './ReconcileWeekNeeds.ts';

const monday = '2026-12-14';
const thursday = '2026-12-17';
const saturday = '2026-12-19';
const nextMonday = '2026-12-21';

describe('ReconcileWeekNeeds', () => {
  let today: string;
  let catalog: InMemoryShoppingCatalog;
  let reconcile: ReconcileWeekNeeds;
  let getShoppingList: GetShoppingList;

  beforeEach(() => {
    today = monday;
    catalog = new InMemoryShoppingCatalog({
      Lentejas: ['Chorizo', 'Cebolla'],
      Tortilla: ['Huevos', 'Cebolla'],
      Arroz: ['Tomate'],
    });
    const needs = new InMemoryWeekNeedsRepository();
    reconcile = new ReconcileWeekNeeds(needs, catalog, { today: () => today });
    getShoppingList = new GetShoppingList(needs, catalog);
  });

  const changeMenu = (week: string, mealsByDate: Record<string, string | null>) =>
    reconcile.run({ week, slots: Object.entries(mealsByDate).map(([date, mealId]) => ({ date, mealId })) });

  const readList = async () =>
    Object.fromEntries((await getShoppingList.run()).map(({ name, meals }) => [name, meals]));

  it('Confirmed menu fills the shopping list', async () => {
    catalog.editMeal('Lentejas', ['Chorizo', 'Zanahoria']);

    await changeMenu(nextMonday, { [nextMonday]: 'Lentejas' });

    expect(await readList()).toEqual({ Chorizo: ['Lentejas'], Zanahoria: ['Lentejas'] });
  });

  it('Day gone by creates no needs', async () => {
    today = thursday;

    await changeMenu(monday, { [monday]: 'Lentejas', [thursday]: 'Tortilla' });

    expect(await readList()).toEqual({ Cebolla: ['Tortilla'], Huevos: ['Tortilla'] });
  });

  it('Meal moved from a day gone by to a coming day', async () => {
    today = thursday;
    await changeMenu(monday, { [monday]: 'Lentejas' });
    expect(await readList()).toEqual({});

    await changeMenu(monday, { [monday]: null, [saturday]: 'Lentejas' });

    expect(await readList()).toEqual({ Cebolla: ['Lentejas'], Chorizo: ['Lentejas'] });
  });

  it('Meal replaced before clearing', async () => {
    await changeMenu(monday, { [thursday]: 'Lentejas' });

    await changeMenu(monday, { [thursday]: 'Tortilla' });

    expect(await readList()).toEqual({ Cebolla: ['Tortilla'], Huevos: ['Tortilla'] });
  });

  it('Shared ingredient still needed', async () => {
    await changeMenu(monday, { [thursday]: 'Lentejas', [saturday]: 'Tortilla' });

    await changeMenu(monday, { [thursday]: null, [saturday]: 'Tortilla' });

    expect((await readList()).Cebolla).toEqual(['Tortilla']);
  });

  it('Pending need outlives its day', async () => {
    await changeMenu(monday, { [monday]: 'Lentejas', [saturday]: 'Tortilla' });
    today = thursday;

    await changeMenu(monday, { [monday]: 'Lentejas', [saturday]: 'Arroz' });

    expect(await readList()).toEqual({ Cebolla: ['Lentejas'], Chorizo: ['Lentejas'], Tomate: ['Arroz'] });
  });

  it('Meal edited after confirming', async () => {
    await changeMenu(monday, { [thursday]: 'Lentejas', [saturday]: 'Tortilla' });
    catalog.editMeal('Lentejas', ['Morcilla', 'Cebolla']);
    catalog.editMeal('Fabada', ['Chorizo']);

    await changeMenu(monday, { [thursday]: 'Lentejas', [saturday]: 'Arroz' });

    expect(await readList()).toEqual({ Cebolla: ['Lentejas'], Chorizo: ['Lentejas'], Tomate: ['Arroz'] });
  });

  it('fails when a meal to record is missing from the catalog', async () => {
    await expect(changeMenu(monday, { [thursday]: 'Paella' })).rejects.toThrow(MealMissingFromCatalogError);
  });
});
