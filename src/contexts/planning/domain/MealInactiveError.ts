export class MealInactiveError extends Error {
  constructor(mealId: string) {
    super(`Meal ${mealId} is inactive`);
    this.name = 'MealInactiveError';
  }
}
