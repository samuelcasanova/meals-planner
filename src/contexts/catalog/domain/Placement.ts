import { mealtimeValues, type Mealtime } from '../../shared-kernel/Mealtime.ts';
import { FixedMealNeedsOneSlotError } from './FixedMealNeedsOneSlotError.ts';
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
  fixed: boolean;
}

export class Placement {
  readonly mealtimes: readonly Mealtime[];
  readonly weekdays: readonly Weekday[];
  readonly season: readonly number[];
  readonly repeatGap: number;
  readonly fixed: boolean;

  private constructor(mealtimes: Mealtime[], weekdays: Weekday[], season: number[], repeatGap: number, fixed: boolean) {
    this.mealtimes = mealtimes;
    this.weekdays = weekdays;
    this.season = season;
    this.repeatGap = repeatGap;
    this.fixed = fixed;
  }

  static from(raw: PlacementInput): Placement {
    const mealtimes = inOrderOf(mealtimeValues, raw.mealtimes, 'mealtime');
    if (mealtimes.length === 0) throw new MealtimeRequiredError();
    const weekdays = inOrderOf(weekdayValues, raw.weekdays, 'weekday');
    if (weekdays.length === 0) throw new WeekdayRequiredError();
    if (raw.fixed && (mealtimes.length > 1 || weekdays.length > 1)) throw new FixedMealNeedsOneSlotError();
    const season = inOrderOf(months, raw.season, 'month');
    const repeatGap = raw.fixed ? 1 : raw.repeatGap;
    if (!repeatGapValues.includes(repeatGap)) {
      throw new InvalidPlacementError(`repeat gap must be from ${repeatGapValues[0]} to ${repeatGapValues.at(-1)}`);
    }
    const allYear = season.length === months.length;
    return new Placement(mealtimes, weekdays, allYear ? [] : season, repeatGap, raw.fixed);
  }

  static default(): Placement {
    return new Placement([...mealtimeValues], [...weekdayValues], [], 2, false);
  }

  hasSameFixedSlotAs(other: Placement): boolean {
    return (
      this.fixed && other.fixed && this.mealtimes[0] === other.mealtimes[0] && this.weekdays[0] === other.weekdays[0]
    );
  }
}
