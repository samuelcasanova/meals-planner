import { MealMissingFromCatalogError } from '../domain/MealMissingFromCatalogError.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import type { MenuStatus } from '../domain/MenuStatus.ts';
import type { RuleWarning } from '../domain/RuleWarning.ts';
import type { SlotStateKind } from '../domain/SlotStateKind.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';

export interface SlotView {
  date: string;
  mealtime: Mealtime;
  state: SlotStateKind;
  pinned: boolean;
  warnings: RuleWarning[];
  meal: { id: string; name: string; category: string } | null;
}

export interface WeekMenuView {
  week: string;
  status: MenuStatus;
  slots: SlotView[];
}

export function toWeekMenuView(
  menu: WeekMenu,
  catalog: readonly CatalogEntry[],
  served: ReadonlyMap<string, WeekId>,
): WeekMenuView {
  const entries = new Map(catalog.map((entry) => [entry.meal.id.value, entry]));
  return {
    week: menu.week.value,
    status: menu.status,
    slots: menu.slots.map(({ ref, state }): SlotView => {
      const base = { date: ref.date, mealtime: ref.mealtime };
      if (state.kind !== 'meal') return { ...base, state: state.kind, pinned: false, warnings: [], meal: null };

      const entry = entries.get(state.mealId.value);
      if (entry === undefined) throw new MealMissingFromCatalogError(state.mealId.value);
      const meal = { id: state.mealId.value, name: entry.name, category: entry.category };
      const warnings = entry.meal.findWarnings(ref, served.get(state.mealId.value));
      return { ...base, state: 'meal', pinned: state.pinned, warnings, meal };
    }),
  };
}
