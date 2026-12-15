import type { Suggestion } from '../domain/MealSuggester.ts';
import type { RuleWarning } from '../domain/RuleWarning.ts';

export interface SuggestionView {
  meal: { id: string; name: string; category: string };
  sameCategory: boolean;
  weeksSinceServed: number | null;
  warnings: RuleWarning[];
}

export const toSuggestionView = ({ entry, sameCategory, weeksSinceServed, warnings }: Suggestion): SuggestionView => ({
  meal: { id: entry.meal.id.value, name: entry.name, category: entry.category },
  sameCategory,
  weeksSinceServed,
  warnings,
});
