import { mealtimeValues, type Mealtime } from '../../shared-kernel/Mealtime.ts';
import { InvalidPlacementError } from './InvalidPlacementError.ts';
import { MealtimeRequiredError } from './MealtimeRequiredError.ts';
import { weekdayValues, type Weekday } from '../../shared-kernel/Weekday.ts';
import { WeekdayRequiredError } from './WeekdayRequiredError.ts';

const months = Array.from({ length: 12 }, (_, index) => index + 1);

export const repeatGapValues: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8];

function inOrderOf<T>(allowed: readonly T[], given: readonly unknown[], name: string): T[] {
  const unknown = given.find((value) => !allowed.includes(value as T));
  if (unknown !== undefined) throw new InvalidPlacementError(`unknown ${name} "${String(unknown)}"`);
  return allowed.filter((value) => given.includes(value));
}

export interface PlacementInput {
  mealtimes: readonly string[];
  weekdays: readonly string[];
  season: readonly number[];
  repeatGap: number;
}

export class Placement {
  readonly mealtimes: readonly Mealtime[];
  readonly weekdays: readonly Weekday[];
  readonly season: readonly number[];
  readonly repeatGap: number;

  private constructor(mealtimes: Mealtime[], weekdays: Weekday[], season: number[], repeatGap: number) {
    this.mealtimes = mealtimes;
    this.weekdays = weekdays;
    this.season = season;
    this.repeatGap = repeatGap;
  }

  static from(raw: PlacementInput): Placement {
    const mealtimes = inOrderOf(mealtimeValues, raw.mealtimes, 'mealtime');
    if (mealtimes.length === 0) throw new MealtimeRequiredError();
    const weekdays = inOrderOf(weekdayValues, raw.weekdays, 'weekday');
    if (weekdays.length === 0) throw new WeekdayRequiredError();
    const season = inOrderOf(months, raw.season, 'month');
    if (!repeatGapValues.includes(raw.repeatGap)) {
      throw new InvalidPlacementError(`repeat gap must be from ${repeatGapValues[0]} to ${repeatGapValues.at(-1)}`);
    }
    return new Placement(mealtimes, weekdays, season.length === months.length ? [] : season, raw.repeatGap);
  }

  static default(): Placement {
    return new Placement([...mealtimeValues], [...weekdayValues], [], 2);
  }
}
