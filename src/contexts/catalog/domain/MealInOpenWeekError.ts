export class MealInOpenWeekError extends Error {
  constructor(id: string) {
    super(`The meal "${id}" is in the draft of an open week and cannot be deleted`);
    this.name = 'MealInOpenWeekError';
  }
}
