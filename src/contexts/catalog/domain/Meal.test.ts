import { describe, expect, it } from 'vitest';
import { Category } from './Category.ts';
import { Meal } from './Meal.ts';
import { MealName } from './MealName.ts';
import { Placement } from './Placement.ts';

const dinnerOnFridays = Placement.from({ mealtimes: ['dinner'], weekdays: ['friday'], season: [1, 2], repeatGap: 4 });

const add = () =>
  Meal.add({ name: MealName.from('Lentejas'), category: Category.from('green'), placement: Placement.default() });

describe('Meal.add', () => {
  it('creates an active meal with its name, category and placement', () => {
    const meal = add();

    expect(meal.name.value).toBe('Lentejas');
    expect(meal.category.value).toBe('green');
    expect(meal.placement).toEqual(Placement.default());
    expect(meal.active).toBe(true);
  });

  it('gives every meal its own id', () => {
    expect(add().id.value).not.toBe(add().id.value);
  });
});

describe('Meal.edit', () => {
  const edit = (meal: Meal) =>
    meal.edit({
      name: MealName.from('Lentejas estofadas'),
      category: Category.from('blue'),
      placement: dinnerOnFridays,
    });

  it('changes name, category and placement, keeping the id', () => {
    const meal = add();

    const edited = edit(meal);

    expect(edited.id).toEqual(meal.id);
    expect(edited.name.value).toBe('Lentejas estofadas');
    expect(edited.category.value).toBe('blue');
    expect(edited.placement).toEqual(dinnerOnFridays);
  });

  it('keeps the active flag', () => {
    const inactive = Meal.from({
      id: crypto.randomUUID(),
      name: 'Lentejas',
      category: 'green',
      active: false,
      placement: Placement.default(),
    });

    expect(edit(add()).active).toBe(true);
    expect(edit(inactive).active).toBe(false);
  });
});
