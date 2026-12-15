import { z } from 'zod';
import { menuStatusValues } from '../../contexts/planning/domain/MenuStatus.ts';
import { ruleWarningValues } from '../../contexts/planning/domain/RuleWarning.ts';
import { slotStateKindValues } from '../../contexts/planning/domain/SlotStateKind.ts';
import { mealtimeValues } from '../../contexts/shared-kernel/Mealtime.ts';

export const slotSchema = z.object({
  date: z.string(),
  mealtime: z.enum(mealtimeValues),
  state: z.enum(slotStateKindValues),
  pinned: z.boolean(),
  warnings: z.array(z.enum(ruleWarningValues)),
  meal: z.object({ id: z.string(), name: z.string(), category: z.string() }).nullable(),
});

export const weekMenuSchema = z.object({
  week: z.string(),
  status: z.enum(menuStatusValues),
  slots: z.array(slotSchema),
});

export const openWeekMenusSchema = z.object({
  current: z.object({ week: z.string(), menu: weekMenuSchema.nullable() }),
  next: z.object({ week: z.string(), menu: weekMenuSchema.nullable() }),
});

export const replaceMealSchema = z.object({ mealId: z.string() });

export const replacementSchema = z.object({
  meal: z.object({ id: z.string(), name: z.string(), category: z.string() }),
  sameCategory: z.boolean(),
  weeksSinceServed: z.number().nullable(),
  warnings: z.array(z.enum(ruleWarningValues)),
});

export const replacementsSchema = z.array(replacementSchema);

export const moveMealSchema = z.object({
  to: z.object({ date: z.string(), mealtime: z.enum(mealtimeValues) }),
});

export const destinationSchema = z.object({
  date: z.string(),
  mealtime: z.enum(mealtimeValues),
  state: z.enum(slotStateKindValues),
  meal: z.object({ id: z.string(), name: z.string(), category: z.string() }).nullable(),
  movedWarnings: z.array(z.enum(ruleWarningValues)),
  swappedWarnings: z.array(z.enum(ruleWarningValues)),
});

export const destinationsSchema = z.array(destinationSchema);

export const weekMenuErrorSchema = z.object({
  code: z.enum([
    'invalid-week',
    'invalid-date',
    'week-menu-not-found',
    'slot-not-found',
    'week-not-open',
    'week-not-next',
    'menu-already-confirmed',
    'slot-has-no-meal',
    'slot-has-meal',
    'no-meal-fits',
    'meal-not-found',
    'meal-already-in-week',
    'meal-inactive',
    'move-to-same-slot',
  ]),
  message: z.string(),
});

export type Destination = z.infer<typeof destinationSchema>;
export type Replacement = z.infer<typeof replacementSchema>;
export type WeekMenuErrorCode = z.infer<typeof weekMenuErrorSchema>['code'];
export type WeekMenu = z.infer<typeof weekMenuSchema>;
export type OpenWeekMenus = z.infer<typeof openWeekMenusSchema>;
export type WeekMenuSlot = z.infer<typeof slotSchema>;
