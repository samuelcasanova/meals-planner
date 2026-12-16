import { describe, expect, it } from 'vitest';
import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { Category } from './Category.ts';
import { DuplicateIngredientError } from './DuplicateIngredientError.ts';
import { Meal } from './Meal.ts';
import { MealName } from './MealName.ts';
import { Placement } from './Placement.ts';

const dinnerOnFridays = Placement.from({
  mealtimes: ['dinner'],
  weekdays: ['friday'],
  season: [1, 2],
  repeatGap: 4,
  fixed: false,
});

const onion = IngredientId.generate();
const tomato = IngredientId.generate();

const details = (ingredientIds: IngredientId[] = []) => ({
  name: MealName.from('Lentejas'),
  category: Category.from('green'),
  ingredientIds,
  placement: Placement.default(),
});

const add = (ingredientIds: IngredientId[] = []) => Meal.add(details(ingredientIds));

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

  it('starts with no ingredients when none are given', () => {
    expect(add().ingredientIds).toEqual([]);
  });

  it('keeps the ingredients in the order given', () => {
    expect(add([tomato, onion]).ingredientIds).toEqual([tomato, onion]);
  });

  it('Same ingredient twice', () => {
    expect(() => add([onion, tomato, onion])).toThrow(DuplicateIngredientError);
  });
});

describe('Meal.edit', () => {
  const edit = (meal: Meal) =>
    meal.edit({
      name: MealName.from('Lentejas estofadas'),
      category: Category.from('blue'),
      ingredientIds: [tomato],
      placement: dinnerOnFridays,
    });

  it('changes name, category and placement, keeping the id', () => {
    const meal = add();

    const edited = edit(meal);

    expect(edited.id).toEqual(meal.id);
    expect(edited.name.value).toBe('Lentejas estofadas');
    expect(edited.category.value).toBe('blue');
    expect(edited.ingredientIds).toEqual([tomato]);
    expect(edited.placement).toEqual(dinnerOnFridays);
  });

  it('rejects the same ingredient twice', () => {
    expect(() => add().edit({ ...details([onion, onion]) })).toThrow(DuplicateIngredientError);
  });

  it('keeps the active flag', () => {
    const inactive = Meal.from({
      id: crypto.randomUUID(),
      name: 'Lentejas',
      category: 'green',
      active: false,
      ingredientIds: [],
      placement: Placement.default(),
    });

    expect(edit(add()).active).toBe(true);
    expect(edit(inactive).active).toBe(false);
  });
});

describe('Meal.deactivate and Meal.reactivate', () => {
  const populated = () => Meal.add({ ...details([onion, tomato]), placement: dinnerOnFridays });

  it('deactivates a meal, keeping its id and every detail', () => {
    const meal = populated();

    const inactive = meal.deactivate();

    expect(inactive.active).toBe(false);
    expect(inactive).toEqual({ ...meal, active: false });
    expect(meal.active).toBe(true);
  });

  it('reactivates a deactivated meal, keeping every detail', () => {
    const meal = populated();

    expect(meal.deactivate().reactivate()).toEqual(meal);
  });

  it('leaves a meal already in that state as it is', () => {
    const meal = populated();

    expect(meal.reactivate()).toEqual(meal);
    expect(meal.deactivate().deactivate()).toEqual(meal.deactivate());
  });
});
