import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { IngredientName } from './IngredientName.ts';

export class Ingredient {
  readonly id: IngredientId;
  readonly name: IngredientName;

  private constructor(id: IngredientId, name: IngredientName) {
    this.id = id;
    this.name = name;
  }

  static from(stored: { id: string; name: string }): Ingredient {
    return new Ingredient(IngredientId.from(stored.id), IngredientName.from(stored.name));
  }

  static add(name: IngredientName): Ingredient {
    return new Ingredient(IngredientId.generate(), name);
  }

  rename(name: IngredientName): Ingredient {
    return new Ingredient(this.id, name);
  }
}
