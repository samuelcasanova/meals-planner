import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { Category } from '../domain/Category.ts';
import { FixedSlotAvailability } from '../domain/FixedSlotAvailability.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { IngredientsExist } from '../domain/IngredientsExist.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameUniqueness } from '../domain/MealNameUniqueness.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement, type PlacementInput } from '../domain/Placement.ts';
import { MealViews, type MealView } from './MealView.ts';

export class AddMeal {
  private readonly meals: MealRepository;
  private readonly uniqueness: MealNameUniqueness;
  private readonly fixedSlots: FixedSlotAvailability;
  private readonly ingredientsExist: IngredientsExist;
  private readonly views: MealViews;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.uniqueness = new MealNameUniqueness(meals);
    this.fixedSlots = new FixedSlotAvailability(meals);
    this.ingredientsExist = new IngredientsExist(ingredients);
    this.views = new MealViews(ingredients);
  }

  async run(input: {
    name: string;
    category: string;
    ingredientIds?: string[];
    placement?: PlacementInput;
  }): Promise<MealView> {
    const meal = Meal.add({
      name: MealName.from(input.name),
      category: Category.from(input.category),
      ingredientIds: (input.ingredientIds ?? []).map((id) => IngredientId.from(id)),
      placement: input.placement ? Placement.from(input.placement) : Placement.default(),
    });
    await this.ingredientsExist.ensureAll(meal.ingredientIds);
    await this.uniqueness.ensureAvailable(meal);
    await this.fixedSlots.ensureAvailable(meal);
    await this.meals.save(meal);
    return this.views.one(meal);
  }
}
