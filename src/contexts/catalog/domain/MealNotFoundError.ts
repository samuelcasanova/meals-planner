export class MealNotFoundError extends Error {
  constructor(id: string) {
    super(`There is no meal with id "${id}" in the catalog`);
    this.name = 'MealNotFoundError';
  }
}
