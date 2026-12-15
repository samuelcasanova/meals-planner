import type { ListMeals } from '../../catalog/application/ListMeals.ts';
import type { MealView } from '../../catalog/application/MealView.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import { PlannableMeal } from '../domain/PlannableMeal.ts';

export class CatalogMealCatalog implements MealCatalog {
  private readonly listMeals: ListMeals;

  constructor(listMeals: ListMeals) {
    this.listMeals = listMeals;
  }

  async all(): Promise<CatalogEntry[]> {
    return this.entriesOf(await this.listMeals.run());
  }

  async search(text: string): Promise<CatalogEntry[]> {
    return this.entriesOf(await this.listMeals.run({ search: text }));
  }

  private entriesOf(meals: MealView[]): CatalogEntry[] {
    return meals.map(({ id, name, category, active, placement }) => ({
      meal: PlannableMeal.from({ id: MealId.from(id), active, ...placement }),
      name,
      category,
    }));
  }
}
