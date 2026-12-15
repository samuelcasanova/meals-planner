import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { MenuGenerator } from './MenuGenerator.ts';
import { PlannableMeal, type PlannableMealDetails } from './PlannableMeal.ts';

const week = WeekId.from('2026-12-21');
const slots = SlotRef.allOf(week);
const slot = (date: string, mealtime: 'lunch' | 'dinner') => SlotRef.from(date, mealtime);

function meal(overrides: Partial<PlannableMealDetails> = {}): PlannableMeal {
  return PlannableMeal.from({
    id: MealId.generate(),
    active: true,
    mealtimes: [...mealtimeValues],
    weekdays: [...weekdayValues],
    season: [],
    repeatGap: 1,
    ...overrides,
  });
}

function manyMeals(count: number, overrides: Partial<PlannableMealDetails> = {}): PlannableMeal[] {
  return Array.from({ length: count }, () => meal(overrides));
}

function sequence(...values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length]!;
}

const generator = new MenuGenerator();
const noneTaken = new Set<string>();

describe('MenuGenerator placement rules', () => {
  it('puts a meal only in a slot allowing its mealtime and weekday', () => {
    const paella = meal({ mealtimes: ['lunch'], weekdays: ['sunday'] });

    const chosen = generator.choose(slots, [paella], noneTaken, Math.random);

    expect([...chosen.keys()]).toEqual(['2026-12-27 lunch']);
  });

  it('never chooses an inactive meal', () => {
    const fabada = meal({ active: false });

    expect(generator.choose(slots, [fabada], noneTaken, Math.random).size).toBe(0);
  });

  it('checks the season against each slot date', () => {
    const newYearWeek = SlotRef.allOf(WeekId.from('2026-12-28'));
    const cocido = meal({ season: [1] });

    const chosen = generator.choose(newYearWeek, [cocido], noneTaken, Math.random);

    expect([...chosen.keys()]).toHaveLength(1);
    expect([...chosen.keys()][0]).toMatch(/^2027-01-0[123] /);
  });

  it('leaves out the meals already taken in the week', () => {
    const lentejas = meal();
    const tortilla = meal();

    const chosen = generator.choose(slots, [lentejas, tortilla], new Set([lentejas.id.value]), Math.random);

    expect([...chosen.values()].map(({ value }) => value)).toEqual([tortilla.id.value]);
  });

  it('puts no meal twice', () => {
    const chosen = generator.choose(slots, manyMeals(30), noneTaken, Math.random);

    const ids = [...chosen.values()].map(({ value }) => value);
    expect(ids).toHaveLength(14);
    expect(new Set(ids).size).toBe(14);
  });
});

describe('MenuGenerator sequential pass', () => {
  it('keeps a meal for the only slot that allows it', () => {
    const merluza = meal({ mealtimes: ['dinner'], weekdays: ['monday', 'friday'] });
    const others = manyMeals(30, { weekdays: ['monday'], mealtimes: ['dinner'] });

    for (let run = 0; run < 20; run++) {
      const chosen = generator.choose(slots, [merluza, ...others], noneTaken, Math.random);
      expect(chosen.get('2026-12-25 dinner')?.value).toBe(merluza.id.value);
    }
  });

  it('leaves out a slot no meal allows and fills the other 13', () => {
    const lunches = manyMeals(30, { mealtimes: ['lunch'] });
    const dinners = manyMeals(30, {
      mealtimes: ['dinner'],
      weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'saturday', 'sunday'],
    });

    const chosen = generator.choose(slots, [...lunches, ...dinners], noneTaken, Math.random);

    expect(chosen.size).toBe(13);
    expect(chosen.has('2026-12-25 dinner')).toBe(false);
  });

  it('leaves 5 dinners out when two meals allow dinner', () => {
    const dinners = manyMeals(2, { mealtimes: ['dinner'] });
    const lunches = manyMeals(30, { mealtimes: ['lunch'] });

    const chosen = generator.choose(slots, [...dinners, ...lunches], noneTaken, Math.random);

    const dinnerKeys = [...chosen.keys()].filter((key) => key.endsWith('dinner'));
    expect(dinnerKeys).toHaveLength(2);
    expect(chosen.size).toBe(9);
  });

  it('serves the first slot in calendar order when one meal fits all', () => {
    const only = meal();

    const chosen = generator.choose(slots, [only], noneTaken, Math.random);

    expect([...chosen.keys()]).toEqual(['2026-12-21 lunch']);
  });

  it('chooses the highest random score', () => {
    const [first, second] = manyMeals(2);
    const oneSlot = [slot('2026-12-21', 'lunch')];

    const chosen = generator.choose(oneSlot, [first!, second!], noneTaken, sequence(0.1, 0.9));

    expect(chosen.get('2026-12-21 lunch')).toBe(second!.id);
  });

  it('gives different menus for different random sequences', () => {
    const meals = manyMeals(30);

    const menus = [sequence(0.1, 0.7, 0.3, 0.9), sequence(0.8, 0.2, 0.5, 0.05, 0.6)].map((random) =>
      [...generator.choose(slots, meals, noneTaken, random).values()].map(({ value }) => value).join(),
    );

    expect(menus[0]).not.toBe(menus[1]);
  });
});
