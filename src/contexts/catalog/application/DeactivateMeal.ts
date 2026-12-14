import { MealId } from '../../shared-kernel/MealId.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { MealViews, type MealView } from './MealView.ts';

export class DeactivateMeal {
  private readonly meals: MealRepository;
  private readonly views: MealViews;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.views = new MealViews(ingredients);
  }

  async run(input: { id: string }): Promise<MealView> {
    const stored = await this.meals.findById(MealId.from(input.id));
    if (!stored) throw new MealNotFoundError(input.id);

    const changed = stored.deactivate();
    await this.meals.save(changed);
    return this.views.one(changed);
  }
}
