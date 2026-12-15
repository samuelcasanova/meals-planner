import { SlotChangeRejectedError } from './SlotChangeRejectedError.ts';
import {
  destinationsSchema,
  openWeekMenusSchema,
  replacementsSchema,
  weekMenuErrorSchema,
  weekMenuSchema,
  type Destination,
  type OpenWeekMenus,
  type Replacement,
  type WeekMenu,
} from '../../contracts/weekMenus.ts';

export const openWeekMenusQueryKey = ['week-menus', 'open'];

export async function fetchOpenWeekMenus(): Promise<OpenWeekMenus> {
  const response = await fetch('/api/week-menus/open');
  if (!response.ok) throw new Error(`GET /api/week-menus/open answered ${response.status}`);
  return openWeekMenusSchema.parse(await response.json());
}

export async function generateWeekMenu(week: string): Promise<WeekMenu> {
  const response = await fetch(`/api/week-menus/${week}/generate`, { method: 'POST' });
  if (!response.ok) throw new Error(`POST /api/week-menus/${week}/generate answered ${response.status}`);
  return weekMenuSchema.parse(await response.json());
}

export type SlotAction = 'pin' | 'unpin' | 'empty' | 'fill';

export async function changeSlot(
  week: string,
  slot: { date: string; mealtime: string },
  action: SlotAction,
): Promise<WeekMenu> {
  const url = `/api/week-menus/${week}/slots/${slot.date}/${slot.mealtime}/${action}`;
  const response = await fetch(url, { method: 'POST' });
  if (!response.ok) {
    const error = weekMenuErrorSchema.safeParse(await response.json().catch(() => null));
    throw new SlotChangeRejectedError(error.data?.code);
  }
  return weekMenuSchema.parse(await response.json());
}

type SlotAddress = { date: string; mealtime: string };

const slotUrl = (week: string, slot: SlotAddress, action: string) =>
  `/api/week-menus/${week}/slots/${slot.date}/${slot.mealtime}/${action}`;

export const suggestionsQueryKey = (week: string, slot: SlotAddress) => [
  'week-menus',
  week,
  slot.date,
  slot.mealtime,
  'suggestions',
];

export async function fetchSuggestions(week: string, slot: SlotAddress): Promise<Replacement[]> {
  const url = slotUrl(week, slot, 'suggestions');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return replacementsSchema.parse(await response.json());
}

export const replacementsQueryKey = (week: string, slot: SlotAddress, search: string) => [
  'week-menus',
  week,
  slot.date,
  slot.mealtime,
  'replacements',
  search,
];

export async function fetchReplacements(week: string, slot: SlotAddress, search: string): Promise<Replacement[]> {
  const url = `${slotUrl(week, slot, 'replacements')}?${new URLSearchParams({ search })}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return replacementsSchema.parse(await response.json());
}

export async function replaceMeal(week: string, slot: SlotAddress, mealId: string): Promise<WeekMenu> {
  const response = await fetch(slotUrl(week, slot, 'replace'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mealId }),
  });
  if (!response.ok) {
    const error = weekMenuErrorSchema.safeParse(await response.json().catch(() => null));
    throw new SlotChangeRejectedError(error.data?.code);
  }
  return weekMenuSchema.parse(await response.json());
}

export const destinationsQueryKey = (week: string, slot: SlotAddress) => [
  'week-menus',
  week,
  slot.date,
  slot.mealtime,
  'destinations',
];

export async function fetchDestinations(week: string, slot: SlotAddress): Promise<Destination[]> {
  const url = slotUrl(week, slot, 'destinations');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return destinationsSchema.parse(await response.json());
}

export async function moveMeal(week: string, slot: SlotAddress, to: SlotAddress): Promise<WeekMenu> {
  const response = await fetch(slotUrl(week, slot, 'move'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to: { date: to.date, mealtime: to.mealtime } }),
  });
  if (!response.ok) {
    const error = weekMenuErrorSchema.safeParse(await response.json().catch(() => null));
    throw new SlotChangeRejectedError(error.data?.code);
  }
  return weekMenuSchema.parse(await response.json());
}
