export class IngredientNameRequiredError extends Error {
  constructor() {
    super('The ingredient name is required');
    this.name = 'IngredientNameRequiredError';
  }
}
