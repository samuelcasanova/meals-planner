export class MealServedError extends Error {
  constructor(id: string) {
    super(`The meal "${id}" was served and cannot be deleted`);
    this.name = 'MealServedError';
  }
}
