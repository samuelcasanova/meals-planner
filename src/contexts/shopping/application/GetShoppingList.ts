import type { ShoppingCatalog } from '../domain/ShoppingCatalog.ts';
import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';

export interface NeededIngredientView {
  id: string;
  name: string;
  meals: string[];
}

export class GetShoppingList {
  private readonly needs: WeekNeedsRepository;
  private readonly catalog: ShoppingCatalog;

  constructor(needs: WeekNeedsRepository, catalog: ShoppingCatalog) {
    this.needs = needs;
    this.catalog = catalog;
  }

  async run(): Promise<NeededIngredientView[]> {
    const pending = (await this.needs.findPending()).flatMap((week) => week.pendingMeals());
    const meals = await this.catalog.listMeals();
    const ingredients = await this.catalog.listIngredients();

    return ingredients
      .map(({ id, name }) => {
        const needing = pending.filter(({ ingredientIds }) => ingredientIds.some(({ value }) => value === id.value));
        const mealIds = new Set(needing.map(({ mealId }) => mealId.value));
        return {
          id: id.value,
          name,
          meals: meals.filter((meal) => mealIds.has(meal.id.value)).map(({ name }) => name),
        };
      })
      .filter(({ meals }) => meals.length > 0);
  }
}
