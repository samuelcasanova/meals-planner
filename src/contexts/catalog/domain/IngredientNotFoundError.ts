export class IngredientNotFoundError extends Error {
  constructor(id: string) {
    super(`There is no ingredient with id "${id}" in the list`);
    this.name = 'IngredientNotFoundError';
  }
}
