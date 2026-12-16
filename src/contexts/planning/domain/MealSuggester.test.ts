import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from './MealCatalog.ts';
import { MealSuggester } from './MealSuggester.ts';
import { PlannableMeal, type PlannableMealDetails } from './PlannableMeal.ts';

const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
const fridayDinner = SlotRef.from('2026-12-25', 'dinner');
const nothingTaken = new Set<string>();

function entry(name: string, category: string, overrides: Partial<PlannableMealDetails> = {}): CatalogEntry {
  return {
    name,
    category,
    meal: PlannableMeal.from({
      id: MealId.generate(),
      active: true,
      mealtimes: [...mealtimeValues],
      weekdays: [...weekdayValues],
      season: [],
      repeatGap: 1,
      fixed: false,
      ...overrides,
    }),
  };
}

const served = (...entries: [CatalogEntry, string][]) =>
  new Map(entries.map(([{ meal }, monday]) => [meal.id.value, WeekId.from(monday)]));

const noneServed = new Map<string, WeekId>();
const suggester = new MealSuggester();
const namesOf = (suggestions: { entry: CatalogEntry }[]) => suggestions.map(({ entry }) => entry.name);
const firstInOrder = () => 0;

describe('MealSuggester', () => {
  it('Same category before longest unserved', () => {
    const garbanzos = entry('Garbanzos', 'green');
    const pizza = entry('Pizza casera', 'red');

    const suggestions = suggester.suggest(
      [pizza, garbanzos],
      mondayLunch,
      'green',
      nothingTaken,
      served([garbanzos, '2026-11-30'], [pizza, '2026-11-09']),
      firstInOrder,
    );

    expect(namesOf(suggestions)).toEqual(['Garbanzos', 'Pizza casera']);
    expect(suggestions.map(({ sameCategory }) => sameCategory)).toEqual([true, false]);
  });

  it('Longest unserved first within a category', () => {
    const garbanzos = entry('Garbanzos', 'green');
    const judias = entry('Judías', 'green');
    const guisantes = entry('Guisantes', 'green');

    const suggestions = suggester.suggest(
      [garbanzos, judias, guisantes],
      mondayLunch,
      'green',
      nothingTaken,
      served([garbanzos, '2026-11-30'], [judias, '2026-11-09']),
      firstInOrder,
    );

    expect(namesOf(suggestions)).toEqual(['Guisantes', 'Judías', 'Garbanzos']);
    expect(suggestions.map(({ weeksSinceServed }) => weeksSinceServed)).toEqual([null, 6, 3]);
  });

  it('Rule-breaking meals only fill the places left', () => {
    const fitting = ['Sopa', 'Ensalada', 'Gazpacho'].map((name) => entry(name, 'blue'));
    const lunchOnly = ['Paella', 'Cocido', 'Fabes', 'Migas'].map((name) =>
      entry(name, 'green', { mealtimes: ['lunch'] }),
    );

    const suggestions = suggester.suggest(
      [...lunchOnly, ...fitting],
      fridayDinner,
      'green',
      nothingTaken,
      noneServed,
      firstInOrder,
    );

    expect(suggestions).toHaveLength(5);
    expect(namesOf(suggestions.slice(0, 3)).sort()).toEqual(['Ensalada', 'Gazpacho', 'Sopa']);
    expect(suggestions.slice(0, 3).every(({ warnings }) => warnings.length === 0)).toBe(true);
    expect(suggestions.slice(3).map(({ warnings }) => warnings)).toEqual([['mealtime'], ['mealtime']]);
  });

  it('Meals in the week and inactive meals never suggested', () => {
    const pizza = entry('Pizza casera', 'red');
    const fabada = entry('Fabada', 'red', { active: false });
    const tortilla = entry('Tortilla', 'green');

    const suggestions = suggester.suggest(
      [pizza, fabada, tortilla],
      mondayLunch,
      'green',
      new Set([pizza.meal.id.value]),
      noneServed,
      firstInOrder,
    );

    expect(namesOf(suggestions)).toEqual(['Tortilla']);
  });

  it('suggests at most 5 meals', () => {
    const many = Array.from({ length: 9 }, (_, index) => entry(`Plato ${index}`, 'green'));

    expect(suggester.suggest(many, mondayLunch, 'green', nothingTaken, noneServed, firstInOrder)).toHaveLength(5);
  });

  it('puts equally good meals in random order', () => {
    const many = Array.from({ length: 9 }, (_, index) => entry(`Plato ${index}`, 'green'));
    const ascending = (() => {
      let next = 0;
      return () => (next++ % 9) / 9;
    })();
    const descending = (() => {
      let next = 9;
      return () => (next-- % 9) / 9;
    })();

    const one = namesOf(suggester.suggest(many, mondayLunch, 'green', nothingTaken, noneServed, ascending));
    const other = namesOf(suggester.suggest(many, mondayLunch, 'green', nothingTaken, noneServed, descending));

    expect(one).not.toEqual(other);
  });

  it('has no category to match for a slot without a meal', () => {
    const suggestions = suggester.suggest(
      [entry('Tortilla', 'green')],
      mondayLunch,
      undefined,
      nothingTaken,
      noneServed,
      firstInOrder,
    );

    expect(suggestions.map(({ sameCategory }) => sameCategory)).toEqual([false]);
  });

  it('warns about a meal served too recently, using the served history', () => {
    const lentejas = entry('Lentejas', 'green', { repeatGap: 2 });

    const [suggestion] = suggester.suggest(
      [lentejas],
      mondayLunch,
      'green',
      nothingTaken,
      served([lentejas, '2026-12-14']),
      firstInOrder,
    );

    expect(suggestion).toMatchObject({ warnings: ['repeat-gap'], weeksSinceServed: 1 });
  });
});
