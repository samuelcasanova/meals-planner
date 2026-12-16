import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';

export interface RecordedMeal {
  mealId: MealId;
  ingredientIds: readonly IngredientId[];
  cleared: boolean;
}

export interface StoredMeal {
  mealId: string;
  ingredientIds: readonly string[];
  cleared: boolean;
}

export interface PlannedMeal {
  date: string;
  mealId: MealId;
}

export interface MenuToReconcile {
  slots: readonly PlannedMeal[];
  ingredientsOf: (mealId: MealId) => readonly IngredientId[];
  today: string;
}

export class WeekNeeds {
  readonly week: WeekId;
  readonly meals: readonly RecordedMeal[];

  private constructor(week: WeekId, meals: readonly RecordedMeal[]) {
    this.week = week;
    this.meals = meals;
  }

  static from(stored: { week: string; meals: readonly StoredMeal[] }): WeekNeeds {
    const meals = stored.meals.map(({ mealId, ingredientIds, cleared }) => ({
      mealId: MealId.from(mealId),
      ingredientIds: ingredientIds.map(IngredientId.from),
      cleared,
    }));
    return new WeekNeeds(WeekId.from(stored.week), meals);
  }

  reconcile({ slots, ingredientsOf, today }: MenuToReconcile): WeekNeeds {
    const onMenu = new Set(slots.map(({ mealId }) => mealId.value));
    const meals = new Map(
      this.meals
        .filter(({ mealId, cleared }) => cleared || onMenu.has(mealId.value))
        .map((meal) => [meal.mealId.value, meal]),
    );
    for (const { date, mealId } of slots) {
      if (date < today || meals.has(mealId.value)) continue;
      meals.set(mealId.value, { mealId, ingredientIds: ingredientsOf(mealId), cleared: false });
    }
    return new WeekNeeds(this.week, [...meals.values()]);
  }

  clear(): WeekNeeds {
    return new WeekNeeds(
      this.week,
      this.meals.map((meal) => ({ ...meal, cleared: true })),
    );
  }

  pendingMeals(): RecordedMeal[] {
    return this.meals.filter(({ cleared }) => !cleared);
  }
}
