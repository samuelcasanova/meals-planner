import type { MealId } from '../../shared-kernel/MealId.ts';
import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { PlannableMeal } from './PlannableMeal.ts';

export type Assignment = ReadonlyMap<string, MealId>;

const randomPart = 3;
const longestRepeatGap = 8;

export class MenuGenerator {
  choose(
    slots: readonly SlotRef[],
    meals: readonly PlannableMeal[],
    taken: ReadonlySet<string>,
    served: ReadonlyMap<string, WeekId>,
    random: () => number,
  ): Assignment {
    const used = new Set(taken);
    const assignment = new Map<string, MealId>();
    const weeksSince = (meal: PlannableMeal, slot: SlotRef): number => {
      const last = served.get(meal.id.value);
      return last === undefined ? longestRepeatGap : slot.week.weeksFrom(last);
    };
    const candidatesOf = (slot: SlotRef) =>
      meals.filter((meal) => !used.has(meal.id.value) && meal.fits(slot, served.get(meal.id.value)));

    const fewestCandidatesFirst = slots
      .map((slot) => ({ slot, count: candidatesOf(slot).length }))
      .sort((a, b) => a.count - b.count)
      .map(({ slot }) => slot);

    for (const slot of fewestCandidatesFirst) {
      const candidates = candidatesOf(slot);
      const best =
        candidates.find((meal) => meal.fixed) ??
        highestScore(candidates, (meal) => Math.min(weeksSince(meal, slot), longestRepeatGap) + random() * randomPart);
      if (best === undefined) continue;
      used.add(best.id.value);
      assignment.set(slot.key, best.id);
    }
    return assignment;
  }
}

function highestScore(
  candidates: readonly PlannableMeal[],
  score: (meal: PlannableMeal) => number,
): PlannableMeal | undefined {
  let best: { meal: PlannableMeal; score: number } | undefined;
  for (const meal of candidates) {
    const mealScore = score(meal);
    if (best === undefined || mealScore > best.score) best = { meal, score: mealScore };
  }
  return best?.meal;
}
