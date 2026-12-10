import { useMutation, useQueryClient } from '@tanstack/react-query';
import { mealSchema, type MealErrorCode } from '../../contracts/meals.ts';
import styles from './AddMealForm.module.css';
import { AddMealRejectedError } from './AddMealRejectedError.ts';
import { categoryLabels } from './categories.ts';
import { addMeal, mealsQueryKey } from './mealsApi.ts';

const rejectionMessages: Partial<Record<MealErrorCode, string>> = {
  'meal-name-required': 'Escribe el nombre del plato.',
  'meal-name-already-in-catalog': 'Ya hay un plato con ese nombre.',
};

const messageFor = (error: Error) =>
  (error instanceof AddMealRejectedError && error.code && rejectionMessages[error.code]) ||
  'No se pudo guardar el plato.';

export function AddMealForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const adding = useMutation({
    mutationFn: addMeal,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: mealsQueryKey });
      onClose();
    },
  });

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        adding.mutate({ name: String(fields.get('name')), category: String(fields.get('category')) });
      }}
    >
      <label className={styles.field}>
        Nombre
        <input name="name" className={styles.control} autoFocus autoComplete="off" />
      </label>
      <label className={styles.field}>
        Tipo
        <select name="category" className={styles.control}>
          {mealSchema.shape.category.options.map((category) => (
            <option key={category} value={category}>
              {categoryLabels[category]}
            </option>
          ))}
        </select>
      </label>
      {adding.isError && (
        <p role="alert" className={styles.error}>
          {messageFor(adding.error)}
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className={styles.save} disabled={adding.isPending}>
          Guardar
        </button>
        <button type="button" className={styles.cancel} onClick={onClose}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
