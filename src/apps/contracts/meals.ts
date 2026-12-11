import { z } from 'zod';
import { categoryValues } from '../../contexts/catalog/domain/Category.ts';

export const mealSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.enum(categoryValues),
  active: z.boolean(),
});

export const mealsSchema = z.array(mealSchema);

export const addMealSchema = z.object({ name: z.string(), category: z.string() });

export const editMealSchema = addMealSchema;

export const mealErrorSchema = z.object({
  code: z.enum(['meal-name-required', 'invalid-category', 'meal-name-already-in-catalog', 'meal-not-found']),
  message: z.string(),
});

export type Meal = z.infer<typeof mealSchema>;
export type AddMealRequest = z.infer<typeof addMealSchema>;
export type EditMealRequest = z.infer<typeof editMealSchema>;
export type MealErrorCode = z.infer<typeof mealErrorSchema>['code'];
