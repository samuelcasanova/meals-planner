import { InvalidCategoryError } from './InvalidCategoryError.ts';

export const categoryValues = ['green', 'blue', 'red'] as const;

export type CategoryValue = (typeof categoryValues)[number];

export class Category {
  readonly value: CategoryValue;

  private constructor(value: CategoryValue) {
    this.value = value;
  }

  static from(raw: string): Category {
    const value = categoryValues.find((candidate) => candidate === raw);
    if (!value) throw new InvalidCategoryError(raw);
    return new Category(value);
  }
}
