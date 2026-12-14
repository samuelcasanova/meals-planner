import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { Category } from './Category.ts';
import { Meal } from './Meal.ts';
import { MealName } from './MealName.ts';
import { MealNameAlreadyInCatalogError } from './MealNameAlreadyInCatalogError.ts';
import { MealNameUniqueness } from './MealNameUniqueness.ts';
import { Placement } from './Placement.ts';

const meal = (name: string) =>
  Meal.add({
    name: MealName.from(name),
    category: Category.from('green'),
    ingredientIds: [],
    placement: Placement.default(),
  });

describe('MealNameUniqueness', () => {
  let meals: InMemoryMealRepository;
  let uniqueness: MealNameUniqueness;

  beforeEach(async () => {
    meals = new InMemoryMealRepository();
    uniqueness = new MealNameUniqueness(meals);
    await meals.save(meal('Salmón al horno'));
  });

  it('accepts a name no other meal has', async () => {
    await expect(uniqueness.ensureAvailable(meal('Lentejas'))).resolves.toBeUndefined();
  });

  it('rejects the name of another meal in another spelling', async () => {
    await expect(uniqueness.ensureAvailable(meal('salmon al  HORNO'))).rejects.toThrow(MealNameAlreadyInCatalogError);
  });
});
