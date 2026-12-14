import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { IngredientNotFoundError } from './IngredientNotFoundError.ts';
import type { IngredientRepository } from './IngredientRepository.ts';

export class IngredientsExist {
  private readonly ingredients: IngredientRepository;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
  }

  async ensureAll(ids: readonly IngredientId[]): Promise<void> {
    for (const id of ids) {
      if (!(await this.ingredients.findById(id))) throw new IngredientNotFoundError(id.value);
    }
  }
}
