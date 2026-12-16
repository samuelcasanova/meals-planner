import { describe, expect, it } from 'vitest';
import { AddIngredient } from '../../catalog/application/AddIngredient.ts';
import { AddMeal } from '../../catalog/application/AddMeal.ts';
import { DeactivateMeal } from '../../catalog/application/DeactivateMeal.ts';
import { ListIngredients } from '../../catalog/application/ListIngredients.ts';
import { ListMeals } from '../../catalog/application/ListMeals.ts';
import { InMemoryIngredientRepository } from '../../catalog/infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../../catalog/infrastructure/InMemoryMealRepository.ts';
import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { CatalogShoppingCatalog } from './CatalogShoppingCatalog.ts';

describe('CatalogShoppingCatalog', () => {
  const setup = () => {
    const meals = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    return {
      addIngredient: new AddIngredient(ingredients),
      addMeal: new AddMeal(meals, ingredients),
      deactivateMeal: new DeactivateMeal(meals, ingredients),
      catalog: new CatalogShoppingCatalog(new ListMeals(meals, ingredients), new ListIngredients(ingredients)),
    };
  };

  it('lists the meals with the ids of their ingredients, inactive ones included', async () => {
    const { addIngredient, addMeal, deactivateMeal, catalog } = setup();
    const chorizo = await addIngredient.run({ name: 'Chorizo' });
    const lentejas = await addMeal.run({ name: 'Lentejas', category: 'green', ingredientIds: [chorizo.id] });
    await deactivateMeal.run({ id: lentejas.id });

    expect(await catalog.listMeals()).toEqual([
      { id: MealId.from(lentejas.id), name: 'Lentejas', ingredientIds: [IngredientId.from(chorizo.id)] },
    ]);
  });

  it('lists the ingredients in the order of the ingredient list', async () => {
    const { addIngredient, catalog } = setup();
    const zanahoria = await addIngredient.run({ name: 'Zanahoria' });
    const ajo = await addIngredient.run({ name: 'Ajo' });

    expect(await catalog.listIngredients()).toEqual([
      { id: IngredientId.from(ajo.id), name: 'Ajo' },
      { id: IngredientId.from(zanahoria.id), name: 'Zanahoria' },
    ]);
  });
});
