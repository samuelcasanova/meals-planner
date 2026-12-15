export class MealTwiceInWeekError extends Error {
  constructor(mealId: string, week: string) {
    super(`Meal ${mealId} would appear twice in the week of ${week}`);
    this.name = 'MealTwiceInWeekError';
  }
}
