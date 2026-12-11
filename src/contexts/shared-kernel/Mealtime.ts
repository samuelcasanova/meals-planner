export const mealtimeValues = ['lunch', 'dinner'] as const;

export type Mealtime = (typeof mealtimeValues)[number];
