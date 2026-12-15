export const slotStateKindValues = ['meal', 'empty', 'unfilled'] as const;

export type SlotStateKind = (typeof slotStateKindValues)[number];
