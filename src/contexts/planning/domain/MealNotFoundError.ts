export class MealNotFoundError extends Error {
  constructor(mealId: string) {
    super(`Meal ${mealId} is not in the catalog`);
    this.name = 'MealNotFoundError';
  }
}
