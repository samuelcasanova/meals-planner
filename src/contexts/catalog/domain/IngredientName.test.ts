import { describe, expect, it } from 'vitest';
import { IngredientName } from './IngredientName.ts';
import { IngredientNameRequiredError } from './IngredientNameRequiredError.ts';

describe('IngredientName', () => {
  it('removes leading, trailing and repeated spaces', () => {
    expect(IngredientName.from('  Pan   rallado ').value).toBe('Pan rallado');
  });

  it.each(['', '   '])('is required: rejects "%s"', (name) => {
    expect(() => IngredientName.from(name)).toThrow(IngredientNameRequiredError);
  });

  it('ignores case, accents and spaces when compared', () => {
    expect(IngredientName.from('Limón').key).toBe(IngredientName.from(' limon ').key);
  });
});
