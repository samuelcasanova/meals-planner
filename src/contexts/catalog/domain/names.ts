export const tidyName = (raw: string): string => raw.replace(/\s+/g, ' ').trim();

export const nameKey = (name: string): string => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
