import type { Meal } from '../../contracts/meals.ts';

export const categoryLabels: Record<Meal['category'], string> = {
  green: 'Verde',
  blue: 'Azul',
  red: 'Rojo',
};

export const categoryDescriptions: Record<Meal['category'], string> = {
  green: 'saludable',
  blue: 'equilibrado',
  red: 'poco saludable',
};
