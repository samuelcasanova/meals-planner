import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { Ingredient } from '../domain/Ingredient.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';

export class InMemoryIngredientRepository implements IngredientRepository {
  private readonly ingredients: Ingredient[] = [];

  async save(ingredient: Ingredient): Promise<void> {
    const position = this.ingredients.findIndex((stored) => stored.id.value === ingredient.id.value);
    if (position === -1) this.ingredients.push(ingredient);
    else this.ingredients[position] = ingredient;
  }

  async findById(id: IngredientId): Promise<Ingredient | undefined> {
    return this.ingredients.find((stored) => stored.id.value === id.value);
  }

  async remove(id: IngredientId): Promise<void> {
    const position = this.ingredients.findIndex((stored) => stored.id.value === id.value);
    if (position !== -1) this.ingredients.splice(position, 1);
  }

  async findAll(): Promise<Ingredient[]> {
    return [...this.ingredients];
  }

  async isNameTakenByAnotherIngredient(ingredient: Ingredient): Promise<boolean> {
    return this.ingredients.some(
      (stored) => stored.name.key === ingredient.name.key && stored.id.value !== ingredient.id.value,
    );
  }
}
