import { beforeEach, describe, expect, it } from 'vitest';
import { AddIngredient } from '../../catalog/application/AddIngredient.ts';
import { AddMeal } from '../../catalog/application/AddMeal.ts';
import { DeleteIngredient } from '../../catalog/application/DeleteIngredient.ts';
import { EditMeal } from '../../catalog/application/EditMeal.ts';
import { ListIngredients } from '../../catalog/application/ListIngredients.ts';
import { ListMeals } from '../../catalog/application/ListMeals.ts';
import { RenameIngredient } from '../../catalog/application/RenameIngredient.ts';
import { InMemoryIngredientRepository } from '../../catalog/infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../../catalog/infrastructure/InMemoryMealRepository.ts';
import { CatalogShoppingCatalog } from '../infrastructure/CatalogShoppingCatalog.ts';
import { InMemoryWeekNeedsRepository } from '../infrastructure/InMemoryWeekNeedsRepository.ts';
import { GetShoppingList } from './GetShoppingList.ts';
import { ReconcileWeekNeeds } from './ReconcileWeekNeeds.ts';

const today = '2026-12-17';
const saturday = '2026-12-19';
const currentWeek = '2026-12-14';
const nextWeek = '2026-12-21';

describe('GetShoppingList', () => {
  let meals: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let reconcile: ReconcileWeekNeeds;
  let getShoppingList: GetShoppingList;
  let ingredientIds: Map<string, string>;

  beforeEach(() => {
    meals = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    ingredientIds = new Map();
    const needs = new InMemoryWeekNeedsRepository();
    const catalog = new CatalogShoppingCatalog(new ListMeals(meals, ingredients), new ListIngredients(ingredients));
    reconcile = new ReconcileWeekNeeds(needs, catalog, { today: () => today });
    getShoppingList = new GetShoppingList(needs, catalog);
  });

  const ingredientId = async (name: string) => {
    const id = ingredientIds.get(name) ?? (await new AddIngredient(ingredients).run({ name })).id;
    ingredientIds.set(name, id);
    return id;
  };

  const addMeal = async (name: string, ...ingredientNames: string[]) => {
    const ids: string[] = [];
    for (const ingredient of ingredientNames) ids.push(await ingredientId(ingredient));
    return (await new AddMeal(meals, ingredients).run({ name, category: 'green', ingredientIds: ids })).id;
  };

  const readList = async () => (await getShoppingList.run()).map(({ name, meals }) => ({ name, meals }));

  it('is empty when nothing is needed', async () => {
    expect(await getShoppingList.run()).toEqual([]);
  });

  it('Ingredient needed by two meals listed once', async () => {
    const tortilla = await addMeal('Tortilla', 'Cebolla');
    const lentejas = await addMeal('Lentejas', 'Cebolla');
    await reconcile.run({
      week: nextWeek,
      slots: [
        { date: '2026-12-21', mealId: tortilla },
        { date: '2026-12-22', mealId: lentejas },
      ],
    });

    expect(await getShoppingList.run()).toEqual([
      { id: ingredientIds.get('Cebolla'), name: 'Cebolla', meals: ['Lentejas', 'Tortilla'] },
    ]);
  });

  it('Meal of two weeks named once', async () => {
    const lentejas = await addMeal('Lentejas', 'Chorizo');

    await reconcile.run({ week: currentWeek, slots: [{ date: saturday, mealId: lentejas }] });
    await reconcile.run({ week: nextWeek, slots: [{ date: '2026-12-21', mealId: lentejas }] });

    expect(await readList()).toEqual([{ name: 'Chorizo', meals: ['Lentejas'] }]);
  });

  it('Shopping list in alphabetical order', async () => {
    const guiso = await addMeal('Guiso', 'Zanahoria', 'Ñora', 'aceite');

    await reconcile.run({ week: currentWeek, slots: [{ date: saturday, mealId: guiso }] });

    expect((await readList()).map(({ name }) => name)).toEqual(['aceite', 'Ñora', 'Zanahoria']);
  });

  it('Renamed ingredient on the shopping list', async () => {
    const lentejas = await addMeal('Lentejas', 'Chorizo');
    await reconcile.run({ week: currentWeek, slots: [{ date: saturday, mealId: lentejas }] });

    await new RenameIngredient(ingredients).run({ id: await ingredientId('Chorizo'), name: 'Chorizo fresco' });

    expect(await readList()).toEqual([{ name: 'Chorizo fresco', meals: ['Lentejas'] }]);
  });

  it('Deleted ingredient leaves the shopping list', async () => {
    const lentejas = await addMeal('Lentejas', 'Chorizo', 'Zanahoria');
    await reconcile.run({ week: currentWeek, slots: [{ date: saturday, mealId: lentejas }] });

    await new EditMeal(meals, ingredients).run({
      id: lentejas,
      name: 'Lentejas',
      category: 'green',
      ingredientIds: [await ingredientId('Zanahoria')],
      placement: { mealtimes: ['lunch'], weekdays: ['monday'], season: [], repeatGap: 2, fixed: false },
    });
    await new DeleteIngredient(ingredients, meals).run({ id: await ingredientId('Chorizo') });

    expect(await readList()).toEqual([{ name: 'Zanahoria', meals: ['Lentejas'] }]);
  });
});
