import { describe, expect, it } from 'vitest';
import { MealName } from './MealName.ts';
import { MealNameRequiredError } from './MealNameRequiredError.ts';

describe('MealName', () => {
  it('removes leading, trailing and repeated spaces', () => {
    expect(MealName.from('  Pollo   al horno ').value).toBe('Pollo al horno');
  });

  it.each(['', '   '])('is required: rejects "%s"', (name) => {
    expect(() => MealName.from(name)).toThrow(MealNameRequiredError);
  });

  it.each([
    ['Fajitas de pollo', 'fajitas de  POLLO'],
    ['Salmón al horno', 'Salmon al horno'],
    ['Ñoquis', 'noquis'],
    ['Salmón', 'Salmón'.normalize('NFD')],
  ])('gives "%s" and "%s" the same key', (one, other) => {
    expect(MealName.from(one).key).toBe(MealName.from(other).key);
  });

  it('gives different names different keys', () => {
    expect(MealName.from('Pollo asado').key).not.toBe(MealName.from('Polloasado').key);
  });
});
