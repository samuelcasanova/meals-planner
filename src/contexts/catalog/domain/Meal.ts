import { MealId } from '../../shared-kernel/MealId.ts';
import { Category } from './Category.ts';
import { MealName } from './MealName.ts';
import { Placement, type PlacementInput } from './Placement.ts';

interface MealDetails {
  name: MealName;
  category: Category;
  placement: Placement;
}

export class Meal {
  readonly id: MealId;
  readonly name: MealName;
  readonly category: Category;
  readonly placement: Placement;
  readonly active: boolean;

  private constructor(id: MealId, details: MealDetails, active: boolean) {
    this.id = id;
    this.name = details.name;
    this.category = details.category;
    this.placement = details.placement;
    this.active = active;
  }

  static from(stored: {
    id: string;
    name: string;
    category: string;
    active: boolean;
    placement: PlacementInput;
  }): Meal {
    const details = {
      name: MealName.from(stored.name),
      category: Category.from(stored.category),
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
}
