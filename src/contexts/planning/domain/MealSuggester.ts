import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from './MealCatalog.ts';
import type { RuleWarning } from './RuleWarning.ts';

export interface Replacement {
  entry: CatalogEntry;
  sameCategory: boolean;
  weeksSinceServed: number | null;
  warnings: RuleWarning[];
}

const suggestionCount = 5;

export class MealSuggester {
  findReplacements(
    entries: readonly CatalogEntry[],
    slot: SlotRef,
    slotCategory: string | undefined,
    taken: ReadonlySet<string>,
    served: ReadonlyMap<string, WeekId>,
  ): Replacement[] {
    return entries
      .filter(({ meal }) => meal.active && !taken.has(meal.id.value))
      .map((entry) => {
        const lastServed = served.get(entry.meal.id.value);
        return {
          entry,
          sameCategory: slotCategory !== undefined && entry.category === slotCategory,
          weeksSinceServed: lastServed === undefined ? null : slot.week.weeksFrom(lastServed),
          warnings: entry.meal.findWarnings(slot, lastServed),
        };
      });
  }

  suggest(
    entries: readonly CatalogEntry[],
    slot: SlotRef,
    slotCategory: string | undefined,
    taken: ReadonlySet<string>,
    served: ReadonlyMap<string, WeekId>,
    random: () => number,
  ): Replacement[] {
    return this.findReplacements(entries, slot, slotCategory, taken, served)
      .map((suggestion) => ({ suggestion, tiebreaker: random() }))
      .sort((a, b) => compare(a.suggestion, b.suggestion) || a.tiebreaker - b.tiebreaker)
      .slice(0, suggestionCount)
      .map(({ suggestion }) => suggestion);
  }
}

function compare(a: Replacement, b: Replacement): number {
  return (
    Number(a.warnings.length > 0) - Number(b.warnings.length > 0) ||
    Number(b.sameCategory) - Number(a.sameCategory) ||
    weeksAgo(b) - weeksAgo(a)
  );
}

const neverServedWeeks = Number.MAX_SAFE_INTEGER;

const weeksAgo = ({ weeksSinceServed }: Replacement): number => weeksSinceServed ?? neverServedWeeks;
