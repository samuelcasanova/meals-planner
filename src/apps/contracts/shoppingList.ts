import { z } from 'zod';

export const neededIngredientSchema = z.object({ id: z.uuid(), name: z.string(), meals: z.array(z.string()) });

export const shoppingListSchema = z.array(neededIngredientSchema);

export type NeededIngredient = z.infer<typeof neededIngredientSchema>;
