import { beforeEach, describe, expect, it } from 'vitest';
import { ListOpenConfirmedMenus } from '../../planning/application/ListOpenConfirmedMenus.ts';
import { WeekMenu } from '../../planning/domain/WeekMenu.ts';
import { InMemoryWeekMenuRepository } from '../../planning/infrastructure/InMemoryWeekMenuRepository.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { InMemoryShoppingCatalog } from '../infrastructure/InMemoryShoppingCatalog.ts';
import { InMemoryWeekNeedsRepository } from '../infrastructure/InMemoryWeekNeedsRepository.ts';
import { PlanningConfirmedMenus } from '../infrastructure/PlanningConfirmedMenus.ts';
import { ClearShoppingList } from './ClearShoppingList.ts';
import { GetShoppingList } from './GetShoppingList.ts';
import { ReconcileWeekNeeds } from './ReconcileWeekNeeds.ts';
import { RecoverMissedChanges } from './RecoverMissedChanges.ts';

const today = '2026-12-16';
const nextWeek = WeekId.from('2026-12-21');

describe('RecoverMissedChanges', () => {
  let menus: InMemoryWeekMenuRepository;
  let recover: RecoverMissedChanges;
  let clearShoppingList: ClearShoppingList;
  let getShoppingList: GetShoppingList;

  beforeEach(() => {
    const clock = { today: () => today };
    const catalog = new InMemoryShoppingCatalog({ Lentejas: ['Chorizo'] });
    const needs = new InMemoryWeekNeedsRepository();
    menus = new InMemoryWeekMenuRepository();
    recover = new RecoverMissedChanges(
      new PlanningConfirmedMenus(new ListOpenConfirmedMenus(menus, clock)),
      new ReconcileWeekNeeds(needs, catalog, clock),
    );
    clearShoppingList = new ClearShoppingList(needs);
    getShoppingList = new GetShoppingList(needs, catalog);
  });

  const draft = () => WeekMenu.generate(nextWeek, new Map([['2026-12-21 lunch', MealId.from('Lentejas')]]));
  const readNames = async () => (await getShoppingList.run()).map(({ name }) => name);

  it('Missed confirmation recovered', async () => {
    await menus.save(draft().confirm());

    await recover.run();

    expect(await readNames()).toEqual(['Chorizo']);
  });

  it('Nothing missed changes nothing', async () => {
    await menus.save(draft().confirm());
    await recover.run();
    await clearShoppingList.run();

    await recover.run();

    expect(await readNames()).toEqual([]);
  });

  it('Draft of an open week creates no needs', async () => {
    await menus.save(draft());

    await recover.run();

    expect(await readNames()).toEqual([]);
  });
});
