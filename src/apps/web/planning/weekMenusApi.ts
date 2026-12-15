import type { ZodType } from 'zod';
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

type SlotAddress = { date: string; mealtime: string };

export type SlotAction = 'pin' | 'unpin' | 'empty' | 'fill';

export const openWeekMenusQueryKey = ['week-menus', 'open'];

const slotUrl = (week: string, slot: SlotAddress, action: string) =>
  `/api/week-menus/${week}/slots/${slot.date}/${slot.mealtime}/${action}`;

const slotQueryKey = (week: string, slot: SlotAddress, ...rest: string[]) => [
  'week-menus',
  week,
  slot.date,
  slot.mealtime,
  ...rest,
];

async function getJson<T>(url: string, schema: ZodType<T>): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return schema.parse(await response.json());
}

async function postSlot(week: string, slot: SlotAddress, action: string, body?: object): Promise<WeekMenu> {
  const init =
    body === undefined
      ? { method: 'POST' }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  const response = await fetch(slotUrl(week, slot, action), init);
  if (!response.ok) {
    const error = weekMenuErrorSchema.safeParse(await response.json().catch(() => null));
    throw new SlotChangeRejectedError(error.data?.code);
  }
  return weekMenuSchema.parse(await response.json());
}

export const fetchOpenWeekMenus = (): Promise<OpenWeekMenus> => getJson('/api/week-menus/open', openWeekMenusSchema);

export async function generateWeekMenu(week: string): Promise<WeekMenu> {
  const response = await fetch(`/api/week-menus/${week}/generate`, { method: 'POST' });
  if (!response.ok) throw new Error(`POST /api/week-menus/${week}/generate answered ${response.status}`);
  return weekMenuSchema.parse(await response.json());
}

export async function confirmWeekMenu(week: string): Promise<WeekMenu> {
  const response = await fetch(`/api/week-menus/${week}/confirm`, { method: 'POST' });
  if (!response.ok) throw new Error(`POST /api/week-menus/${week}/confirm answered ${response.status}`);
  return weekMenuSchema.parse(await response.json());
}

export const changeSlot = (week: string, slot: SlotAddress, action: SlotAction): Promise<WeekMenu> =>
  postSlot(week, slot, action);

export const replaceMeal = (week: string, slot: SlotAddress, mealId: string): Promise<WeekMenu> =>
  postSlot(week, slot, 'replace', { mealId });

export const moveMeal = (week: string, slot: SlotAddress, to: SlotAddress): Promise<WeekMenu> =>
  postSlot(week, slot, 'move', { to: { date: to.date, mealtime: to.mealtime } });

export const suggestionsQueryKey = (week: string, slot: SlotAddress) => slotQueryKey(week, slot, 'suggestions');

export const fetchSuggestions = (week: string, slot: SlotAddress): Promise<Replacement[]> =>
  getJson(slotUrl(week, slot, 'suggestions'), replacementsSchema);

export const replacementsQueryKey = (week: string, slot: SlotAddress, search: string) =>
  slotQueryKey(week, slot, 'replacements', search);

export const fetchReplacements = (week: string, slot: SlotAddress, search: string): Promise<Replacement[]> =>
  getJson(`${slotUrl(week, slot, 'replacements')}?${new URLSearchParams({ search })}`, replacementsSchema);

export const destinationsQueryKey = (week: string, slot: SlotAddress) => slotQueryKey(week, slot, 'destinations');

export const fetchDestinations = (week: string, slot: SlotAddress): Promise<Destination[]> =>
  getJson(slotUrl(week, slot, 'destinations'), destinationsSchema);
