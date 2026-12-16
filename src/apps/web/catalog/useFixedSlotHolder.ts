import { useQuery } from '@tanstack/react-query';
import type { Placement } from '../../contracts/meals.ts';
import { fetchMeals, wholeCatalog, mealListQueryKey } from './mealsApi.ts';

export function useFixedSlotHolder({ fixed, mealtimes, weekdays }: Placement, mealId?: string): string | undefined {
  const [mealtime] = mealtimes;
  const [weekday] = weekdays;
  const meals = useQuery({
    queryKey: mealListQueryKey(wholeCatalog),
    queryFn: () => fetchMeals(wholeCatalog),
    enabled: fixed && mealtime !== undefined && weekday !== undefined,
  });
  if (!fixed || !mealtime || !weekday) return undefined;

  return meals.data?.find(
    ({ id, placement }) =>
      id !== mealId && placement.fixed && placement.mealtimes[0] === mealtime && placement.weekdays[0] === weekday,
  )?.name;
}
