import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { Category } from './Category.ts';
import { DuplicateIngredientError } from './DuplicateIngredientError.ts';
import { MealName } from './MealName.ts';
import { Placement, type PlacementInput } from './Placement.ts';

interface MealDetails {
  name: MealName;
  category: Category;
  ingredientIds: readonly IngredientId[];
  placement: Placement;
}

function ensureNoDuplicates(name: MealName, ingredientIds: readonly IngredientId[]): void {
  const seen = new Set<string>();
  for (const { value } of ingredientIds) {
    if (seen.has(value)) throw new DuplicateIngredientError(value, name.value);
    seen.add(value);
  }
}

export class Meal {
  readonly id: MealId;
  readonly name: MealName;
  readonly category: Category;
  readonly ingredientIds: readonly IngredientId[];
  readonly placement: Placement;
  readonly active: boolean;

  private constructor(id: MealId, details: MealDetails, active: boolean) {
    ensureNoDuplicates(details.name, details.ingredientIds);
    this.id = id;
    this.name = details.name;
    this.category = details.category;
    this.ingredientIds = [...details.ingredientIds];
    this.placement = details.placement;
    this.active = active;
  }

  static from(stored: {
    id: string;
    name: string;
    category: string;
    active: boolean;
    ingredientIds: readonly string[];
    placement: PlacementInput;
  }): Meal {
    const details = {
      name: MealName.from(stored.name),
      category: Category.from(stored.category),
      ingredientIds: stored.ingredientIds.map((id) => IngredientId.from(id)),
      placement: Placement.from(stored.placement),
    };
    return new Meal(MealId.from(stored.id), details, stored.active);
  }

  static add(details: MealDetails): Meal {
    return new Meal(MealId.generate(), details, true);
  }

  edit(details: MealDetails): Meal {
    return new Meal(this.id, details, this.active);
  }

  deactivate(): Meal {
    return new Meal(this.id, this, false);
  }

  reactivate(): Meal {
    return new Meal(this.id, this, true);
  }
}
