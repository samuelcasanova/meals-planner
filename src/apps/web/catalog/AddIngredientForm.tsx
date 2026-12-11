import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { IngredientErrorCode } from '../../contracts/ingredients.ts';
import styles from './CatalogForm.module.css';
import { IngredientRejectedError } from './IngredientRejectedError.ts';
import { addIngredient, ingredientsQueryKey } from './ingredientsApi.ts';

const rejectionMessages: Record<IngredientErrorCode, string> = {
  'ingredient-name-required': 'Escribe el nombre del ingrediente.',
  'ingredient-name-already-in-list': 'Ya hay un ingrediente con ese nombre.',
};

const messageFor = (error: Error) =>
  (error instanceof IngredientRejectedError && error.code && rejectionMessages[error.code]) ||
  'No se pudo guardar el ingrediente.';

export function AddIngredientForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const adding = useMutation({
    mutationFn: addIngredient,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ingredientsQueryKey });
      onClose();
    },
  });

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        adding.mutate({ name: String(new FormData(event.currentTarget).get('name')) });
      }}
    >
      <label className={styles.field}>
        Nombre
        <input name="name" className={styles.control} autoFocus autoComplete="off" />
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
