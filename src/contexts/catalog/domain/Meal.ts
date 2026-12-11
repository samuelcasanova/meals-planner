import { MealId } from '../../shared-kernel/MealId.ts';
import { Category } from './Category.ts';
import { MealName } from './MealName.ts';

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

  static from(stored: { id: string; name: string; category: string; active: boolean }): Meal {
    return new Meal(
      MealId.from(stored.id),
      MealName.from(stored.name),
      Category.from(stored.category),
      stored.active,
    );
  }

  static add(details: { name: MealName; category: Category }): Meal {
    return new Meal(MealId.generate(), details.name, details.category, true);
  }

  edit(details: { name: MealName; category: Category }): Meal {
    return new Meal(this.id, details.name, details.category, this.active);
  }
}
