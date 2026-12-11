import type { Ingredient } from './Ingredient.ts';
import { IngredientNameAlreadyInListError } from './IngredientNameAlreadyInListError.ts';
import type { IngredientRepository } from './IngredientRepository.ts';

export class IngredientNameUniqueness {
  private readonly ingredients: IngredientRepository;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
  }

  async ensureAvailable(ingredient: Ingredient): Promise<void> {
    if (await this.ingredients.isNameTakenByAnotherIngredient(ingredient)) {
      throw new IngredientNameAlreadyInListError(ingredient.name.value);
    }
  }
}
