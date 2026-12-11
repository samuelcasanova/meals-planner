import type { Placement } from '../../contracts/meals.ts';

type Mealtime = Placement['mealtimes'][number];

export const mealtimeLabels: Record<Mealtime, string> = {
  lunch: 'Comida',
  dinner: 'Cena',
};

export const describeMealtimes = (mealtimes: readonly Mealtime[]): string =>
  mealtimes.length > 1 ? 'Comida o cena' : mealtimes.map((mealtime) => mealtimeLabels[mealtime]).join('');
