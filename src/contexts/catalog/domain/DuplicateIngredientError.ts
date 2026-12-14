export class DuplicateIngredientError extends Error {
  constructor(ingredient: string, meal: string) {
    super(`The ingredient "${ingredient}" is listed twice in "${meal}"`);
    this.name = 'DuplicateIngredientError';
  }
}
