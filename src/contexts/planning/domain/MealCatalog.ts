import type { PlannableMeal } from './PlannableMeal.ts';

export interface CatalogEntry {
  meal: PlannableMeal;
  name: string;
  category: string;
}

export interface MealCatalog {
  all(): Promise<CatalogEntry[]>;
  search(text: string): Promise<CatalogEntry[]>;
}
