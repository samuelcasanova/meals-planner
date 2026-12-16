import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { weekdayValues, type Weekday } from '../../shared-kernel/Weekday.ts';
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
    fixed: false,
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
const noneServed = new Map<string, WeekId>();

describe('MenuGenerator placement rules', () => {
  it('Mealtime and weekday respected', () => {
    const paella = meal({ mealtimes: ['lunch'], weekdays: ['sunday'] });

    const chosen = generator.choose(slots, [paella], noneTaken, noneServed, Math.random);

    expect([...chosen.keys()]).toEqual(['2026-12-27 lunch']);
  });

  it('Inactive meal never chosen', () => {
    const fabada = meal({ active: false });

    expect(generator.choose(slots, [fabada], noneTaken, noneServed, Math.random).size).toBe(0);
  });

  it('Season checked per slot date', () => {
    const newYearWeek = SlotRef.allOf(WeekId.from('2026-12-28'));
    const cocido = meal({ season: [1] });

    const chosen = generator.choose(newYearWeek, [cocido], noneTaken, noneServed, Math.random);

    expect([...chosen.keys()]).toHaveLength(1);
    expect([...chosen.keys()][0]).toMatch(/^2027-01-0[123] /);
  });

  it('leaves out the meals already taken in the week', () => {
    const lentejas = meal();
    const tortilla = meal();

    const chosen = generator.choose(slots, [lentejas, tortilla], new Set([lentejas.id.value]), noneServed, Math.random);

    expect([...chosen.values()].map(({ value }) => value)).toEqual([tortilla.id.value]);
  });

  it('puts no meal twice', () => {
    const chosen = generator.choose(slots, manyMeals(30), noneTaken, noneServed, Math.random);

    const ids = [...chosen.values()].map(({ value }) => value);
    expect(ids).toHaveLength(14);
    expect(new Set(ids).size).toBe(14);
  });
});

describe('MenuGenerator sequential pass', () => {
  it('Meal kept for the slot that needs it', () => {
    const merluza = meal({ mealtimes: ['dinner'], weekdays: ['monday', 'friday'] });
    const others = manyMeals(30, { weekdays: ['monday'], mealtimes: ['dinner'] });

    const merluzaScoresHighest = sequence(0.99, ...others.map(() => 0));

    const chosen = generator.choose(slots, [merluza, ...others], noneTaken, noneServed, merluzaScoresHighest);

    expect(chosen.get('2026-12-25 dinner')).toBe(merluza.id);
    expect(chosen.has('2026-12-21 dinner')).toBe(true);
  });

  it('No meal allows the slot', () => {
    const lunches = manyMeals(30, { mealtimes: ['lunch'] });
    const dinners = manyMeals(30, {
      mealtimes: ['dinner'],
      weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'saturday', 'sunday'],
    });

    const chosen = generator.choose(slots, [...lunches, ...dinners], noneTaken, noneServed, Math.random);

    expect(chosen.size).toBe(13);
    expect(chosen.has('2026-12-25 dinner')).toBe(false);
  });

  it('Too few meals for several slots', () => {
    const dinners = manyMeals(2, { mealtimes: ['dinner'] });
    const lunches = manyMeals(30, { mealtimes: ['lunch'] });

    const chosen = generator.choose(slots, [...dinners, ...lunches], noneTaken, noneServed, Math.random);

    const dinnerKeys = [...chosen.keys()].filter((key) => key.endsWith('dinner'));
    expect(dinnerKeys).toHaveLength(2);
    expect(chosen.size).toBe(9);
  });

  it('serves the first slot in calendar order when one meal fits all', () => {
    const only = meal();

    const chosen = generator.choose(slots, [only], noneTaken, noneServed, Math.random);

    expect([...chosen.keys()]).toEqual(['2026-12-21 lunch']);
  });

  it('chooses the highest random score', () => {
    const [first, second] = manyMeals(2);
    const oneSlot = [slot('2026-12-21', 'lunch')];

    const chosen = generator.choose(oneSlot, [first!, second!], noneTaken, noneServed, sequence(0.1, 0.9));

    expect(chosen.get('2026-12-21 lunch')).toBe(second!.id);
  });

  it('Two generations differ', () => {
    const meals = manyMeals(30);

    const menus = [sequence(0.1, 0.7, 0.3, 0.9), sequence(0.8, 0.2, 0.5, 0.05, 0.6)].map((random) =>
      [...generator.choose(slots, meals, noneTaken, noneServed, random).values()].map(({ value }) => value).join(),
    );

    expect(menus[0]).not.toBe(menus[1]);
  });
});

describe('MenuGenerator served history', () => {
  const lunch = [slot('2026-12-21', 'lunch')];
  const servedWeeksAgo = (entries: [PlannableMeal, string][]) =>
    new Map(entries.map(([served, monday]) => [served.id.value, WeekId.from(monday)]));
  const chosenFor = (meals: PlannableMeal[], served: Map<string, WeekId>, random: () => number) =>
    generator.choose(lunch, meals, noneTaken, served, random).get('2026-12-21 lunch');

  it('Served last week with gap 2', () => {
    const lentejas = meal({ repeatGap: 2 });

    const chosen = chosenFor([lentejas], servedWeeksAgo([[lentejas, '2026-12-14']]), Math.random);

    expect(chosen).toBeUndefined();
  });

  it('Gap 1 allows every week', () => {
    const tortilla = meal({ repeatGap: 1 });

    const chosen = chosenFor([tortilla], servedWeeksAgo([[tortilla, '2026-12-14']]), Math.random);

    expect(chosen).toBe(tortilla.id);
  });

  it('allows a meal once its repeat gap has passed', () => {
    const lentejas = meal({ repeatGap: 2 });

    expect(chosenFor([lentejas], servedWeeksAgo([[lentejas, '2026-12-07']]), Math.random)).toBe(lentejas.id);
  });

  it('Long unserved meal beats the random amount', () => {
    const sixWeeks = meal();
    const threeWeeks = meal();
    const served = servedWeeksAgo([
      [sixWeeks, '2026-11-09'],
      [threeWeeks, '2026-11-30'],
    ]);

    expect(chosenFor([sixWeeks, threeWeeks], served, sequence(0, 0.99))).toBe(sixWeeks.id);
    expect(chosenFor([threeWeeks, sixWeeks], served, sequence(0.99, 0))).toBe(sixWeeks.id);
  });

  it('scores 8 and 20 weeks the same, so the random part decides', () => {
    const eight = meal();
    const twenty = meal();
    const served = servedWeeksAgo([
      [eight, '2026-10-26'],
      [twenty, '2026-08-03'],
    ]);

    expect(chosenFor([eight, twenty], served, sequence(0.5, 0.1))).toBe(eight.id);
    expect(chosenFor([eight, twenty], served, sequence(0.1, 0.5))).toBe(twenty.id);
  });

  it('counts a meal never served as 8 weeks', () => {
    const never = meal();
    const sevenWeeks = meal();
    const served = servedWeeksAgo([[sevenWeeks, '2026-11-02']]);

    expect(chosenFor([never, sevenWeeks], served, sequence(0.1, 0.1))).toBe(never.id);
    expect(chosenFor([sevenWeeks, never], served, sequence(0.1, 0.1))).toBe(never.id);
  });
});

describe('MenuGenerator fixed meals', () => {
  const sundayDinner = '2026-12-27 dinner';
  const mondayDinner = '2026-12-21 dinner';
  const fixedTo = (weekday: Weekday, overrides: Partial<PlannableMealDetails> = {}) =>
    meal({ fixed: true, mealtimes: ['dinner'], weekdays: [weekday], ...overrides });
  const lastWeek = (served: PlannableMeal) => new Map([[served.id.value, WeekId.from('2026-12-14')]]);

  it('Fixed meal served last week chosen again', () => {
    const pizza = fixedTo('sunday');

    const chosen = generator.choose(slots, [...manyMeals(30), pizza], noneTaken, lastWeek(pizza), Math.random);

    expect(chosen.get(sundayDinner)).toBe(pizza.id);
  });

  it('Fixed meal out of season', () => {
    const gazpacho = fixedTo('monday', { season: [7] });

    const chosen = generator.choose(slots, [gazpacho, ...manyMeals(30)], noneTaken, noneServed, Math.random);

    expect(chosen.get(mondayDinner)).toBeDefined();
    expect(chosen.get(mondayDinner)).not.toBe(gazpacho.id);
  });

  it('Inactive fixed meal not chosen', () => {
    const pizza = fixedTo('sunday', { active: false });

    const chosen = generator.choose(slots, [pizza, ...manyMeals(30)], noneTaken, noneServed, Math.random);

    expect(chosen.get(sundayDinner)).toBeDefined();
    expect(chosen.get(sundayDinner)).not.toBe(pizza.id);
  });
});
