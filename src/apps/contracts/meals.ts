import { z } from 'zod';
import { ingredientSchema } from './ingredients.ts';
import { categoryValues } from '../../contexts/catalog/domain/Category.ts';
import { Placement as CatalogPlacement, repeatGapValues } from '../../contexts/catalog/domain/Placement.ts';
import { weekdayValues } from '../../contexts/shared-kernel/Weekday.ts';
import { mealtimeValues } from '../../contexts/shared-kernel/Mealtime.ts';

export const placementSchema = z.object({
  mealtimes: z.array(z.enum(mealtimeValues)),
  weekdays: z.array(z.enum(weekdayValues)),
  season: z.array(z.int()),
  repeatGap: z.int(),
  fixed: z.boolean(),
});

export { repeatGapValues };

export const defaultPlacement = placementSchema.parse(CatalogPlacement.default());

export const mealSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.enum(categoryValues),
  ingredients: z.array(ingredientSchema),
  placement: placementSchema,
  active: z.boolean(),
});

export const mealsSchema = z.array(mealSchema);

export const addMealSchema = z.object({
  name: z.string(),
  category: z.string(),
  ingredientIds: z.array(z.string()).optional(),
  placement: placementSchema.optional(),
});

export const editMealSchema = addMealSchema.extend({
  ingredientIds: z.array(z.string()),
  placement: placementSchema,
});

export const listMealsQuerySchema = z.object({ search: z.string().optional(), category: z.string().optional() });

export const mealErrorSchema = z.object({
  code: z.enum([
    'meal-name-required',
    'invalid-category',
    'mealtime-required',
    'weekday-required',
    'invalid-placement',
    'fixed-meal-needs-one-slot',
    'fixed-slot-taken',
    'ingredient-not-found',
    'duplicate-ingredient',
    'meal-name-already-in-catalog',
    'meal-not-found',
    'meal-served',
    'meal-in-open-week',
  ]),
  message: z.string(),
});

export type Meal = z.infer<typeof mealSchema>;
export type Placement = z.infer<typeof placementSchema>;
export type AddMealRequest = z.infer<typeof addMealSchema>;
export type EditMealRequest = z.infer<typeof editMealSchema>;
export type MealErrorCode = z.infer<typeof mealErrorSchema>['code'];
