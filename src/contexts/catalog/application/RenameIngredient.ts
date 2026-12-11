import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { IngredientName } from '../domain/IngredientName.ts';
import { IngredientNameUniqueness } from '../domain/IngredientNameUniqueness.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { toIngredientView, type IngredientView } from './IngredientView.ts';

export class RenameIngredient {
  private readonly ingredients: IngredientRepository;
  private readonly uniqueness: IngredientNameUniqueness;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
    this.uniqueness = new IngredientNameUniqueness(ingredients);
  }

  async run(input: { id: string; name: string }): Promise<IngredientView> {
    const stored = await this.ingredients.findById(IngredientId.from(input.id));
    if (!stored) throw new IngredientNotFoundError(input.id);

    const renamed = stored.rename(IngredientName.from(input.name));
    await this.uniqueness.ensureAvailable(renamed);
    await this.ingredients.save(renamed);
    return toIngredientView(renamed);
  }
}
