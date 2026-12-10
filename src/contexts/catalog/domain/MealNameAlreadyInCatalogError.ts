export class MealNameAlreadyInCatalogError extends Error {
  constructor(name: string) {
    super(`A meal named "${name}" is already in the catalog`);
    this.name = 'MealNameAlreadyInCatalogError';
  }
}
