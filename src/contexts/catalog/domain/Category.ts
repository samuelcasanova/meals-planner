import { InvalidCategoryError } from './InvalidCategoryError.ts';

const values = ['green', 'blue', 'red'] as const;

export type CategoryValue = (typeof values)[number];

export class Category {
  readonly value: CategoryValue;

  private constructor(value: CategoryValue) {
    this.value = value;
  }

  static from(raw: string): Category {
    const value = values.find((candidate) => candidate === raw);
    if (!value) throw new InvalidCategoryError(raw);
    return new Category(value);
  }
}
