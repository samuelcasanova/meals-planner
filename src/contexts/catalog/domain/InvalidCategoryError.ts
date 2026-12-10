export class InvalidCategoryError extends Error {
  constructor(value: string) {
    super(`"${value}" is not a valid category`);
    this.name = 'InvalidCategoryError';
  }
}
