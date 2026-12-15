import { beforeEach, describe, expect, it } from 'vitest';
import { IngredientNameAlreadyInListError } from '../domain/IngredientNameAlreadyInListError.ts';
import { IngredientNameRequiredError } from '../domain/IngredientNameRequiredError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { AddIngredient } from './AddIngredient.ts';

describe('AddIngredient', () => {
  let ingredients: InMemoryIngredientRepository;
  let addIngredient: AddIngredient;

  beforeEach(() => {
    ingredients = new InMemoryIngredientRepository();
    addIngredient = new AddIngredient(ingredients);
  });

  it('Spaces tidied in an ingredient name', async () => {
    const view = await addIngredient.run({ name: '  Pan   rallado ' });

    expect(view).toEqual({ id: expect.any(String), name: 'Pan rallado' });
    expect(await ingredients.findAll()).toHaveLength(1);
  });

  it('requires a name', async () => {
    await expect(addIngredient.run({ name: '  ' })).rejects.toThrow(IngredientNameRequiredError);
  });

  it('Same ingredient name in another spelling', async () => {
    await addIngredient.run({ name: 'Limón' });

    await expect(addIngredient.run({ name: 'limon' })).rejects.toThrow(IngredientNameAlreadyInListError);
    expect(await ingredients.findAll()).toHaveLength(1);
  });
});
