import { MealId } from '../../shared-kernel/MealId.ts';
import { MealInOpenWeekError } from '../domain/MealInOpenWeekError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { MealServedError } from '../domain/MealServedError.ts';
import type { MealUsage } from './MealUsage.ts';

export class DeleteMeal {
  private readonly meals: MealRepository;
  private readonly usage: MealUsage;

  constructor(meals: MealRepository, usage: MealUsage) {
    this.meals = meals;
    this.usage = usage;
  }

  async run(input: { id: string }): Promise<void> {
    const id = MealId.from(input.id);
    if (!(await this.meals.findById(id))) throw new MealNotFoundError(input.id);

    const use = await this.usage.findUse(input.id);
    if (use === 'served') throw new MealServedError(input.id);
    if (use === 'open-week') throw new MealInOpenWeekError(input.id);
    await this.meals.remove(id);
  }
}
