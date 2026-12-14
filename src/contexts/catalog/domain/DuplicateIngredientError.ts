export class DuplicateIngredientError extends Error {
  constructor(id: string) {
    super(`The ingredient "${id}" is listed twice in the meal`);
    this.name = 'DuplicateIngredientError';
  }
}
