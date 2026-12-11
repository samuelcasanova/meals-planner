import { MealId } from '../../shared-kernel/MealId.ts';
import { Category } from '../domain/Category.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameUniqueness } from '../domain/MealNameUniqueness.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement, type PlacementInput } from '../domain/Placement.ts';
import { toMealView, type MealView } from './MealView.ts';

export class EditMeal {
  private readonly meals: MealRepository;
  private readonly uniqueness: MealNameUniqueness;

  constructor(meals: MealRepository) {
    this.meals = meals;
    this.uniqueness = new MealNameUniqueness(meals);
  }

  async run(input: { id: string; name: string; category: string; placement: PlacementInput }): Promise<MealView> {
    const stored = await this.meals.findById(MealId.from(input.id));
    if (!stored) throw new MealNotFoundError(input.id);

    const edited = stored.edit({
      name: MealName.from(input.name),
      category: Category.from(input.category),
      placement: Placement.from(input.placement),
    });
    await this.uniqueness.ensureAvailable(edited);
    await this.meals.save(edited);
    return toMealView(edited);
  }
}
