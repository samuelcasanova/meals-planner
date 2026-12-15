import { SlotChangeRejectedError } from './SlotChangeRejectedError.ts';
import {
  openWeekMenusSchema,
  weekMenuErrorSchema,
  weekMenuSchema,
  type OpenWeekMenus,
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
