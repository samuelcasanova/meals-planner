import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { Ingredient } from './Ingredient.ts';

export interface IngredientRepository {
  save(ingredient: Ingredient): Promise<void>;
  findById(id: IngredientId): Promise<Ingredient | undefined>;
  findAll(): Promise<Ingredient[]>;
  remove(id: IngredientId): Promise<void>;
  isNameTakenByAnotherIngredient(ingredient: Ingredient): Promise<boolean>;
}
