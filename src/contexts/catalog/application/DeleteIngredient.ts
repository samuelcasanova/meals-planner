import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { IngredientInUseError } from '../domain/IngredientInUseError.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import type { MealRepository } from '../domain/MealRepository.ts';

export class DeleteIngredient {
  private readonly ingredients: IngredientRepository;
  private readonly meals: MealRepository;

  constructor(ingredients: IngredientRepository, meals: MealRepository) {
    this.ingredients = ingredients;
    this.meals = meals;
  }

  async run(input: { id: string }): Promise<void> {
    const id = IngredientId.from(input.id);
    if (!(await this.ingredients.findById(id))) throw new IngredientNotFoundError(input.id);
    if (await this.meals.isIngredientListed(id)) throw new IngredientInUseError(input.id);
    await this.ingredients.remove(id);
  }
}
