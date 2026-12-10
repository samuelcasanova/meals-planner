import { describe, expect, it } from 'vitest';
import { Category } from './Category.ts';
import { Meal } from './Meal.ts';
import { MealName } from './MealName.ts';

describe('Meal.add', () => {
  const add = () => Meal.add(MealName.from('Lentejas'), Category.from('green'));

  it('creates an active meal with its name and category', () => {
    const meal = add();

    expect(meal.name.value).toBe('Lentejas');
    expect(meal.category.value).toBe('green');
    expect(meal.active).toBe(true);
  });

  it('gives every meal its own id', () => {
    expect(add().id.value).not.toBe(add().id.value);
  });
});
