export class MealNameRequiredError extends Error {
  constructor() {
    super('The meal name is required');
    this.name = 'MealNameRequiredError';
  }
}
