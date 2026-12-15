import type { MealId } from '../../shared-kernel/MealId.ts';
import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { PlannableMeal } from './PlannableMeal.ts';

export type Assignment = ReadonlyMap<string, MealId>;

const randomPart = 3;

export class MenuGenerator {
  choose(
    slots: readonly SlotRef[],
    meals: readonly PlannableMeal[],
    taken: ReadonlySet<string>,
    random: () => number,
  ): Assignment {
    const used = new Set(taken);
    const assignment = new Map<string, MealId>();
    const candidatesOf = (slot: SlotRef) => meals.filter((meal) => meal.allows(slot) && !used.has(meal.id.value));

    const fewestCandidatesFirst = slots
      .map((slot) => ({ slot, count: candidatesOf(slot).length }))
      .sort((a, b) => a.count - b.count)
      .map(({ slot }) => slot);

    for (const slot of fewestCandidatesFirst) {
      const best = highestScore(candidatesOf(slot), random);
      if (best === undefined) continue;
      used.add(best.id.value);
      assignment.set(slot.key, best.id);
    }
    return assignment;
  }
}

function highestScore(candidates: readonly PlannableMeal[], random: () => number): PlannableMeal | undefined {
  let best: { meal: PlannableMeal; score: number } | undefined;
  for (const meal of candidates) {
    const score = random() * randomPart;
    if (best === undefined || score > best.score) best = { meal, score };
  }
  return best?.meal;
}
