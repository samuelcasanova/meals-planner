export const ruleWarningValues = ['mealtime', 'weekday', 'season', 'repeat-gap'] as const;

export type RuleWarning = (typeof ruleWarningValues)[number];
