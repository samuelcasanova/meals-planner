import { beforeEach, describe, expect, it } from 'vitest';
import { IngredientNameAlreadyInListError } from '../domain/IngredientNameAlreadyInListError.ts';
import { IngredientNameRequiredError } from '../domain/IngredientNameRequiredError.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { ListIngredients } from './ListIngredients.ts';
import { RenameIngredient } from './RenameIngredient.ts';

describe('RenameIngredient', () => {
  let ingredients: InMemoryIngredientRepository;
  let renameIngredient: RenameIngredient;
  let lemonId: string;

  beforeEach(async () => {
    ingredients = new InMemoryIngredientRepository();
    renameIngredient = new RenameIngredient(ingredients);
    lemonId = (await new AddIngredient(ingredients).run({ name: 'Limon' })).id;
    await new AddIngredient(ingredients).run({ name: 'Puerro' });
  });

  const names = async () => (await new ListIngredients(ingredients).run()).map((ingredient) => ingredient.name);

  it('renames the ingredient, keeping its id', async () => {
    const view = await renameIngredient.run({ id: lemonId, name: '  Lima ' });

    expect(view).toEqual({ id: lemonId, name: 'Lima' });
    expect(await names()).toEqual(['Lima', 'Puerro']);
  });

  it('allows respelling its own name', async () => {
    await renameIngredient.run({ id: lemonId, name: 'Limón' });

    expect(await names()).toEqual(['Limón', 'Puerro']);
  });

  it.each([
    ['PUERRO', IngredientNameAlreadyInListError],
    ['  ', IngredientNameRequiredError],
  ])('rejects "%s" and keeps the old name', async (name, error) => {
    await expect(renameIngredient.run({ id: lemonId, name })).rejects.toThrow(error);
    expect(await names()).toEqual(['Limon', 'Puerro']);
  });

  it('rejects an unknown ingredient', async () => {
    await expect(renameIngredient.run({ id: crypto.randomUUID(), name: 'Lima' })).rejects.toThrow(
      IngredientNotFoundError,
    );
  });
});
