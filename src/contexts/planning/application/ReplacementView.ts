import type { Replacement } from '../domain/MealSuggester.ts';
import type { RuleWarning } from '../domain/RuleWarning.ts';

export interface ReplacementView {
  meal: { id: string; name: string; category: string };
  sameCategory: boolean;
  weeksSinceServed: number | null;
  warnings: RuleWarning[];
}

export const toReplacementView = ({
  entry,
  sameCategory,
  weeksSinceServed,
  warnings,
}: Replacement): ReplacementView => ({
  meal: { id: entry.meal.id.value, name: entry.name, category: entry.category },
  sameCategory,
  weeksSinceServed,
  warnings,
});
