export class IngredientInUseError extends Error {
  constructor(id: string) {
    super(`The ingredient "${id}" is listed by a meal and cannot be deleted`);
    this.name = 'IngredientInUseError';
  }
}
