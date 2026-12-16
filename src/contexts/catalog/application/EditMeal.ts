import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { Category } from '../domain/Category.ts';
import { FixedSlotAvailability } from '../domain/FixedSlotAvailability.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { IngredientsExist } from '../domain/IngredientsExist.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameUniqueness } from '../domain/MealNameUniqueness.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement, type PlacementInput } from '../domain/Placement.ts';
import { MealViews, type MealView } from './MealView.ts';

export class EditMeal {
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
    id: string;
    name: string;
    category: string;
    ingredientIds: string[];
    placement: PlacementInput;
  }): Promise<MealView> {
    const stored = await this.meals.findById(MealId.from(input.id));
    if (!stored) throw new MealNotFoundError(input.id);

    const edited = stored.edit({
      name: MealName.from(input.name),
      category: Category.from(input.category),
      ingredientIds: input.ingredientIds.map((id) => IngredientId.from(id)),
      placement: Placement.from(input.placement),
    });
    await this.ingredientsExist.ensureAll(edited.ingredientIds);
    await this.uniqueness.ensureAvailable(edited);
    await this.fixedSlots.ensureAvailable(edited);
    await this.meals.save(edited);
    return this.views.one(edited);
  }
}
