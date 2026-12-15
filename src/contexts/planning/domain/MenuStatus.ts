export const menuStatusValues = ['draft'] as const;

export type MenuStatus = (typeof menuStatusValues)[number];
