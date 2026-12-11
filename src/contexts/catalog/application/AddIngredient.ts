import { Ingredient } from '../domain/Ingredient.ts';
import { IngredientName } from '../domain/IngredientName.ts';
import { IngredientNameUniqueness } from '../domain/IngredientNameUniqueness.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { toIngredientView, type IngredientView } from './IngredientView.ts';

export class AddIngredient {
  private readonly ingredients: IngredientRepository;
  private readonly uniqueness: IngredientNameUniqueness;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
    this.uniqueness = new IngredientNameUniqueness(ingredients);
  }

  async run(input: { name: string }): Promise<IngredientView> {
    const ingredient = Ingredient.add(IngredientName.from(input.name));
    await this.uniqueness.ensureAvailable(ingredient);
    await this.ingredients.save(ingredient);
    return toIngredientView(ingredient);
  }
}
