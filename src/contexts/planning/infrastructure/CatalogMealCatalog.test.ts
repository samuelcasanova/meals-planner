import { describe, expect, it } from 'vitest';
import { AddMeal } from '../../catalog/application/AddMeal.ts';
import { DeactivateMeal } from '../../catalog/application/DeactivateMeal.ts';
import { ListMeals } from '../../catalog/application/ListMeals.ts';
import { InMemoryIngredientRepository } from '../../catalog/infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../../catalog/infrastructure/InMemoryMealRepository.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { CatalogMealCatalog } from './CatalogMealCatalog.ts';

describe('CatalogMealCatalog', () => {
  const setup = () => {
    const meals = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    return {
      add: new AddMeal(meals, ingredients),
      deactivate: new DeactivateMeal(meals, ingredients),
      catalog: new CatalogMealCatalog(new ListMeals(meals, ingredients)),
    };
  };

  it('maps the placement of a catalog meal and keeps its name and category', async () => {
    const { add, catalog } = setup();
    const paella = await add.run({
      name: 'Paella',
      category: 'red',
      placement: { mealtimes: ['lunch'], weekdays: ['sunday'], season: [12], repeatGap: 3, fixed: false },
    });

    const [entry] = await catalog.all();

    expect(entry).toMatchObject({ name: 'Paella', category: 'red' });
    expect(entry!.meal.id.value).toBe(paella.id);
    expect(entry!.meal.repeatGap).toBe(3);
    expect(entry!.meal.fits(SlotRef.from('2026-12-27', 'lunch'), undefined)).toBe(true);
    expect(entry!.meal.fits(SlotRef.from('2026-12-27', 'dinner'), undefined)).toBe(false);
    expect(entry!.meal.fits(SlotRef.from('2027-01-03', 'lunch'), undefined)).toBe(false);
  });

  it('tells which meals are fixed', async () => {
    const { add, catalog } = setup();
    await add.run({
      name: 'Pizza',
      category: 'red',
      placement: { mealtimes: ['dinner'], weekdays: ['sunday'], season: [], repeatGap: 1, fixed: true },
    });
    await add.run({ name: 'Tortilla', category: 'green' });

    const entries = await catalog.all();

    expect(entries.map(({ name, meal }) => [name, meal.fixed])).toEqual([
      ['Pizza', true],
      ['Tortilla', false],
    ]);
  });

  it('includes inactive meals, which allow no slot', async () => {
    const { add, deactivate, catalog } = setup();
    const fabada = await add.run({ name: 'Fabada', category: 'red' });
    await deactivate.run({ id: fabada.id });

    const [entry] = await catalog.all();

    expect(entry!.meal.active).toBe(false);
    expect(entry!.meal.fits(SlotRef.from('2026-12-21', 'lunch'), undefined)).toBe(false);
  });

  it('searches by name ignoring accents, in alphabetical order', async () => {
    const { add, catalog } = setup();
    for (const name of ['Tortilla', 'Judías', 'Garbanzos con judías']) await add.run({ name, category: 'green' });

    const found = await catalog.search('JUDIAS');

    expect(found.map(({ name }) => name)).toEqual(['Garbanzos con judías', 'Judías']);
    expect(found[0]!.meal.active).toBe(true);
  });

  it('finds nothing when no meal matches', async () => {
    const { add, catalog } = setup();
    await add.run({ name: 'Tortilla', category: 'green' });

    expect(await catalog.search('paella')).toEqual([]);
  });
});
