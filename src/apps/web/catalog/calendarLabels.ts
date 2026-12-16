import type { Placement } from '../../contracts/meals.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';

export const weekdayLabels: Record<Placement['weekdays'][number], { short: string; full: string }> = {
  monday: { short: 'L', full: 'Lunes' },
  tuesday: { short: 'M', full: 'Martes' },
  wednesday: { short: 'X', full: 'Miércoles' },
  thursday: { short: 'J', full: 'Jueves' },
  friday: { short: 'V', full: 'Viernes' },
  saturday: { short: 'S', full: 'Sábado' },
  sunday: { short: 'D', full: 'Domingo' },
};

export const describeSlot = (
  weekday: Placement['weekdays'][number],
  mealtime: Placement['mealtimes'][number],
): string => `${weekdayLabels[weekday].full}, ${mealtimeLabels[mealtime].toLowerCase()}`;

export const monthLabels = [
  { month: 1, short: 'Ene', full: 'Enero' },
  { month: 2, short: 'Feb', full: 'Febrero' },
  { month: 3, short: 'Mar', full: 'Marzo' },
  { month: 4, short: 'Abr', full: 'Abril' },
  { month: 5, short: 'May', full: 'Mayo' },
  { month: 6, short: 'Jun', full: 'Junio' },
  { month: 7, short: 'Jul', full: 'Julio' },
  { month: 8, short: 'Ago', full: 'Agosto' },
  { month: 9, short: 'Sep', full: 'Septiembre' },
  { month: 10, short: 'Oct', full: 'Octubre' },
  { month: 11, short: 'Nov', full: 'Noviembre' },
  { month: 12, short: 'Dic', full: 'Diciembre' },
];
