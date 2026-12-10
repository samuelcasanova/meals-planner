import { describe, expect, it } from 'vitest';
import { Category } from './Category.ts';
import { InvalidCategoryError } from './InvalidCategoryError.ts';

describe('Category', () => {
  it.each(['green', 'blue', 'red'])('accepts %s', (value) => {
    expect(Category.from(value).value).toBe(value);
  });

  it.each(['yellow', 'Green', ''])('rejects "%s"', (value) => {
    expect(() => Category.from(value)).toThrow(InvalidCategoryError);
  });
});
