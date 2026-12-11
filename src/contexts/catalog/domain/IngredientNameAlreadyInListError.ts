export class IngredientNameAlreadyInListError extends Error {
  constructor(name: string) {
    super(`An ingredient named "${name}" is already in the list`);
    this.name = 'IngredientNameAlreadyInListError';
  }
}
