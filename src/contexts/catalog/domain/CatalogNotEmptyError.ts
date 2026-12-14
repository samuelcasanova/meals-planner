export class CatalogNotEmptyError extends Error {
  constructor() {
    super('The catalog already has meals or ingredients, so nothing can be imported');
    this.name = 'CatalogNotEmptyError';
  }
}
