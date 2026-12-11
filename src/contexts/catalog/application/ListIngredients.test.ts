import { describe, expect, it } from 'vitest';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { ListIngredients } from './ListIngredients.ts';

async function listAfterAdding(...names: string[]) {
  const ingredients = new InMemoryIngredientRepository();
  for (const name of names) await new AddIngredient(ingredients).run({ name });
  return (await new ListIngredients(ingredients).run()).map((ingredient) => ingredient.name);
}

describe('ListIngredients', () => {
  it('orders alphabetically, ignoring case and accents', async () => {
    expect(await listAfterAdding('Zanahoria', 'aceite', 'Ñora')).toEqual(['aceite', 'Ñora', 'Zanahoria']);
  });

  it('lists nothing when no ingredient was added', async () => {
    expect(await listAfterAdding()).toEqual([]);
  });
});
