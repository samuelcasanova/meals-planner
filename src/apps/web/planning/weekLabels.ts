import type { Replacement, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { categoryLabels } from '../shared/categories.ts';

export const meallessSlotLabel = (state: WeekMenuSlot['state']) =>
  state === 'empty' ? 'Comemos fuera' : 'Sin opciones';

type RuleWarning = WeekMenuSlot['warnings'][number];

const inSpanish = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' });

const dayNumber = inSpanish({ day: 'numeric' });
const monthName = inSpanish({ month: 'long' });
const weekdayName = inSpanish({ weekday: 'long' });

const atMidnight = (date: string) => new Date(`${date}T00:00:00Z`);

function sundayOf(monday: string): Date {
  const sunday = atMidnight(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  return sunday;
}

export function formatWeekRange(monday: string): string {
  const first = atMidnight(monday);
  const last = sundayOf(monday);
  const sameMonth = monthName.format(first) === monthName.format(last);
  const start = sameMonth ? dayNumber.format(first) : `${dayNumber.format(first)} de ${monthName.format(first)}`;
  return `${start} – ${dayNumber.format(last)} de ${monthName.format(last)}`;
}

export function formatDayHeading(date: string): string {
  const day = atMidnight(date);
  const name = weekdayName.format(day);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${dayNumber.format(day)}`;
}

const mealtimePlurals = { lunch: 'comidas', dinner: 'cenas' } as const;

const plural = (name: string) => (name.endsWith('s') ? name : `${name}s`);

export function formatRuleWarning(warning: RuleWarning, slot: Pick<WeekMenuSlot, 'date' | 'mealtime'>): string {
  switch (warning) {
    case 'mealtime':
      return `No suele ir en ${mealtimePlurals[slot.mealtime]}`;
    case 'weekday':
      return `No suele ir los ${plural(weekdayName.format(atMidnight(slot.date)))}`;
    case 'season':
      return 'Fuera de temporada';
    case 'repeat-gap':
      return 'Aún no toca repetirlo';
  }
}

export function formatSuggestionReason({ meal, sameCategory, weeksSinceServed }: Replacement): string {
  const colour = sameCategory ? 'Mismo color' : categoryLabels[meal.category as keyof typeof categoryLabels];
  const served =
    weeksSinceServed === null
      ? 'aún no servido'
      : `hace ${weeksSinceServed} ${weeksSinceServed === 1 ? 'semana' : 'semanas'}`;
  return `${colour} · ${served}`;
}
