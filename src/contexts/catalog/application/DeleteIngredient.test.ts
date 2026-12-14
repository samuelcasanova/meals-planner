import { beforeEach, describe, expect, it } from 'vitest';
import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { IngredientInUseError } from '../domain/IngredientInUseError.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import { Meal } from '../domain/Meal.ts';
import { Placement } from '../domain/Placement.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { DeleteIngredient } from './DeleteIngredient.ts';
import { ListIngredients } from './ListIngredients.ts';

describe('DeleteIngredient', () => {
  let ingredients: InMemoryIngredientRepository;
  let meals: InMemoryMealRepository;
  let deleteIngredient: DeleteIngredient;
  let garbanzosId: string;

  beforeEach(async () => {
    ingredients = new InMemoryIngredientRepository();
    meals = new InMemoryMealRepository();
    deleteIngredient = new DeleteIngredient(ingredients, meals);
    garbanzosId = (await new AddIngredient(ingredients).run({ name: 'Garbanzos' })).id;
  });

  const names = async () => (await new ListIngredients(ingredients).run()).map((ingredient) => ingredient.name);

  it('deletes an ingredient no meal lists', async () => {
    await new AddIngredient(ingredients).run({ name: 'Ajo' });

    await deleteIngredient.run({ id: garbanzosId });

    expect(await names()).toEqual(['Ajo']);
  });

  it('rejects an ingredient an active meal lists', async () => {
    await new AddMeal(meals, ingredients).run({ name: 'Cocido', category: 'red', ingredientIds: [garbanzosId] });

    await expect(deleteIngredient.run({ id: garbanzosId })).rejects.toThrow(IngredientInUseError);
    expect(await names()).toEqual(['Garbanzos']);
  });

  it('rejects an ingredient an inactive meal lists', async () => {
    await meals.save(
      Meal.from({
        id: crypto.randomUUID(),
        name: 'Cocido',
        category: 'red',
        active: false,
        ingredientIds: [garbanzosId],
        placement: Placement.default(),
      }),
    );

    await expect(deleteIngredient.run({ id: garbanzosId })).rejects.toThrow(IngredientInUseError);
    expect(await names()).toEqual(['Garbanzos']);
  });

  it('rejects an unknown ingredient', async () => {
    await expect(deleteIngredient.run({ id: IngredientId.generate().value })).rejects.toThrow(IngredientNotFoundError);
  });
});
