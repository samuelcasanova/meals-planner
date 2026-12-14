import { z } from 'zod';

export const ingredientSchema = z.object({ id: z.uuid(), name: z.string() });

export const ingredientsSchema = z.array(ingredientSchema);

export const addIngredientSchema = z.object({ name: z.string() });

export const renameIngredientSchema = addIngredientSchema;

export const ingredientErrorSchema = z.object({
  code: z.enum([
    'ingredient-name-required',
    'ingredient-name-already-in-list',
    'ingredient-not-found',
    'ingredient-in-use',
  ]),
  message: z.string(),
});

export type Ingredient = z.infer<typeof ingredientSchema>;
export type AddIngredientRequest = z.infer<typeof addIngredientSchema>;
export type RenameIngredientRequest = z.infer<typeof renameIngredientSchema>;
export type IngredientErrorCode = z.infer<typeof ingredientErrorSchema>['code'];
