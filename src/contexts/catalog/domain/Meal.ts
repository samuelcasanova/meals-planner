import { MealId } from '../../shared-kernel/MealId.ts';
import type { Category } from './Category.ts';
import type { MealName } from './MealName.ts';

export class Meal {
  readonly id: MealId;
  readonly name: MealName;
  readonly category: Category;
  readonly active: boolean;

  private constructor(id: MealId, name: MealName, category: Category, active: boolean) {
    this.id = id;
    this.name = name;
    this.category = category;
    this.active = active;
  }

  static add(name: MealName, category: Category): Meal {
    return new Meal(MealId.generate(), name, category, true);
  }
}
