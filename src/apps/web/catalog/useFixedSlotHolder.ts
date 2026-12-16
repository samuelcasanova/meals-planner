import { useQuery } from '@tanstack/react-query';
import type { Placement } from '../../contracts/meals.ts';
import { fixedSlotOf } from './fixedSlot.ts';
import { fetchMeals, mealListQueryKey, wholeCatalog } from './mealsApi.ts';

export function useFixedSlotHolder(placement: Placement, mealId?: string): string | undefined {
  const wanted = fixedSlotOf(placement);
  const meals = useQuery({
    queryKey: mealListQueryKey(wholeCatalog),
    queryFn: () => fetchMeals(wholeCatalog),
    enabled: wanted !== undefined,
  });
  if (!wanted) return undefined;

  return meals.data?.find((meal) => {
    const slot = fixedSlotOf(meal.placement);
    return meal.id !== mealId && slot?.weekday === wanted.weekday && slot.mealtime === wanted.mealtime;
  })?.name;
}
