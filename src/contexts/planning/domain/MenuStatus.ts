export const menuStatusValues = ['draft', 'confirmed'] as const;

export type MenuStatus = (typeof menuStatusValues)[number];
