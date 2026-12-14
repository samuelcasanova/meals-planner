import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Meal } from '../../contracts/meals.ts';
import styles from './CatalogForm.module.css';
import { MealRejectedError } from './MealRejectedError.ts';
import { deactivateMeal, mealsQueryKey, reactivateMeal } from './mealsApi.ts';

const messageFor = (error: Error) =>
  error instanceof MealRejectedError && error.code === 'meal-not-found'
    ? 'Ese plato ya no está en el catálogo.'
    : 'No se pudo cambiar si el plato está activo.';

export function ActiveSwitch({ meal }: { meal: Meal }) {
  const queryClient = useQueryClient();
  const changing = useMutation({
    mutationFn: () => (meal.active ? deactivateMeal(meal.id) : reactivateMeal(meal.id)),
    onSuccess: async (changed) => {
      queryClient.setQueryData([...mealsQueryKey, meal.id], changed);
      await queryClient.invalidateQueries({ queryKey: mealsQueryKey });
    },
  });

  return (
    <>
      <span className={styles.switchRow}>
        Activo
        <button
          type="button"
          role="switch"
          aria-checked={meal.active}
          aria-label="Activo"
          className={styles.switch}
          disabled={changing.isPending}
          onClick={() => changing.mutate()}
        />
      </span>
      {changing.isError && (
        <p role="alert" className={styles.error}>
          {messageFor(changing.error)}
        </p>
      )}
    </>
  );
}
