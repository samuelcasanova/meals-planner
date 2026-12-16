import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from '../domain/Clock.ts';
import { MealMissingFromCatalogError } from '../domain/MealMissingFromCatalogError.ts';
import type { ShoppingCatalog } from '../domain/ShoppingCatalog.ts';
import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';

export interface ReconcileWeekNeedsInput {
  week: string;
  slots: readonly { date: string; mealId: string | null }[];
}

export class ReconcileWeekNeeds {
  private readonly needs: WeekNeedsRepository;
  private readonly catalog: ShoppingCatalog;
  private readonly clock: Clock;

  constructor(needs: WeekNeedsRepository, catalog: ShoppingCatalog, clock: Clock) {
    this.needs = needs;
    this.catalog = catalog;
    this.clock = clock;
  }

  async run({ week, slots }: ReconcileWeekNeedsInput): Promise<void> {
    const meals = new Map((await this.catalog.listMeals()).map((meal) => [meal.id.value, meal]));
    const recorded = await this.needs.findByWeek(WeekId.from(week));
    const reconciled = recorded.reconcile({
      slots: slots.flatMap(({ date, mealId }) => (mealId === null ? [] : [{ date, mealId: MealId.from(mealId) }])),
      ingredientsOf: ({ value }) => {
        const meal = meals.get(value);
        if (meal === undefined) throw new MealMissingFromCatalogError(value);
        return meal.ingredientIds;
      },
      today: this.clock.today(),
    });
    await this.needs.save(reconciled);
  }
}
