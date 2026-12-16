import { FixedSlotTakenError } from './FixedSlotTakenError.ts';
import type { Meal } from './Meal.ts';
import type { MealRepository } from './MealRepository.ts';

export class FixedSlotAvailability {
  private readonly meals: MealRepository;

  constructor(meals: MealRepository) {
    this.meals = meals;
  }

  async ensureAvailable(meal: Meal): Promise<void> {
    if (!meal.placement.fixed) return;
    const holder = (await this.meals.findAll()).find(
      (other) => other.id.value !== meal.id.value && other.placement.hasSameFixedSlotAs(meal.placement),
    );
    if (holder) throw new FixedSlotTakenError(holder.name.value);
  }
}
