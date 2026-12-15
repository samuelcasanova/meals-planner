export class MealMissingFromCatalogError extends Error {
  constructor(mealId: string) {
    super(`Meal ${mealId} is in a week menu but not in the catalog`);
    this.name = 'MealMissingFromCatalogError';
  }
}
