import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { toIngredientView, type IngredientView } from './IngredientView.ts';

export class ListIngredients {
  private readonly ingredients: IngredientRepository;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
  }

  async run(): Promise<IngredientView[]> {
    const ingredients = await this.ingredients.findAll();
    return ingredients.sort((one, other) => one.name.key.localeCompare(other.name.key, 'es')).map(toIngredientView);
  }
}
