import { beforeEach, describe, expect, it } from 'vitest';
import { MealInOpenWeekError } from '../domain/MealInOpenWeekError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { MealServedError } from '../domain/MealServedError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { DeleteMeal } from './DeleteMeal.ts';
import { ListIngredients } from './ListIngredients.ts';
import { ListMeals } from './ListMeals.ts';
import type { MealUse, MealUsage } from './MealUsage.ts';

describe('DeleteMeal', () => {
  let ingredients: InMemoryIngredientRepository;
  let meals: InMemoryMealRepository;
  let use: MealUse | undefined;
  let mealId: string;

  const usage: MealUsage = { findUse: async () => use };
  const names = async () => (await new ListMeals(meals, ingredients).run({})).map((meal) => meal.name);

  beforeEach(async () => {
    ingredients = new InMemoryIngredientRepository();
    meals = new InMemoryMealRepository();
    use = undefined;
    const chorizo = await new AddIngredient(ingredients).run({ name: 'Chorizo' });
    mealId = (
      await new AddMeal(meals, ingredients).run({ name: 'Fabada', category: 'red', ingredientIds: [chorizo.id] })
    ).id;
  });

  it('Unused meal deleted', async () => {
    await new DeleteMeal(meals, usage).run({ id: mealId });

    expect(await names()).toEqual([]);
    expect((await new ListIngredients(ingredients).run()).map((ingredient) => ingredient.name)).toEqual(['Chorizo']);
  });

  it('Served meal cannot be deleted', async () => {
    use = 'served';

    await expect(new DeleteMeal(meals, usage).run({ id: mealId })).rejects.toThrow(MealServedError);
    expect(await names()).toEqual(['Fabada']);
  });

  it("Meal in an open week's draft cannot be deleted", async () => {
    use = 'open-week';

    await expect(new DeleteMeal(meals, usage).run({ id: mealId })).rejects.toThrow(MealInOpenWeekError);
    expect(await names()).toEqual(['Fabada']);
  });

  it('deletes an inactive meal', async () => {
    const stored = (await meals.findById((await meals.findAll())[0]!.id))!;
    await meals.save(stored.deactivate());

    await new DeleteMeal(meals, usage).run({ id: mealId });

    expect(await names()).toEqual([]);
  });

  it('rejects an unknown meal', async () => {
    await expect(new DeleteMeal(meals, usage).run({ id: crypto.randomUUID() })).rejects.toThrow(MealNotFoundError);
  });
});
