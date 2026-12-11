import { describe, expect, it } from 'vitest';
import { Ingredient } from './Ingredient.ts';
import { IngredientName } from './IngredientName.ts';

describe('Ingredient', () => {
  it('keeps its id when renamed', () => {
    const tomato = Ingredient.add(IngredientName.from('Tomate'));

    const renamed = tomato.rename(IngredientName.from('Tomate triturado'));

    expect(renamed.id).toEqual(tomato.id);
    expect(renamed.name.value).toBe('Tomate triturado');
  });
});
