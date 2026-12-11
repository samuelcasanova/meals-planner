import { describe, expect, it } from 'vitest';
import { Category } from './Category.ts';
import { Meal } from './Meal.ts';
import { MealName } from './MealName.ts';

const add = () => Meal.add({ name: MealName.from('Lentejas'), category: Category.from('green') });

describe('Meal.add', () => {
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

describe('Meal.edit', () => {
  const edit = (meal: Meal) => meal.edit({ name: MealName.from('Lentejas estofadas'), category: Category.from('blue') });

  it('changes name and category, keeping the id', () => {
    const meal = add();

    const edited = edit(meal);

    expect(edited.id).toEqual(meal.id);
    expect(edited.name.value).toBe('Lentejas estofadas');
    expect(edited.category.value).toBe('blue');
  });

  it('keeps the active flag', () => {
    const inactive = Meal.from({ id: add().id.value, name: 'Lentejas', category: 'green', active: false });

    expect(edit(add()).active).toBe(true);
    expect(edit(inactive).active).toBe(false);
  });
});
