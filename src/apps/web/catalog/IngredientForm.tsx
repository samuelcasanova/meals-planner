import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Ingredient, IngredientErrorCode } from '../../contracts/ingredients.ts';
import styles from './CatalogForm.module.css';
import { IngredientRejectedError } from './IngredientRejectedError.ts';
import { ingredientsQueryKey } from './ingredientsApi.ts';

const rejectionMessages: Partial<Record<IngredientErrorCode, string>> = {
  'ingredient-name-required': 'Escribe el nombre del ingrediente.',
  'ingredient-name-already-in-list': 'Ya hay un ingrediente con ese nombre.',
  'ingredient-not-found': 'Ese ingrediente ya no está en la lista.',
};

const messageFor = (error: Error) =>
  (error instanceof IngredientRejectedError && error.code && rejectionMessages[error.code]) ||
  'No se pudo guardar el ingrediente.';

interface IngredientFormProps {
  initialName?: string;
  save: (name: string) => Promise<Ingredient>;
  onSaved?: (ingredient: Ingredient) => void;
  onClose: () => void;
}

export function IngredientForm({ initialName, save, onSaved, onClose }: IngredientFormProps) {
  const queryClient = useQueryClient();
  const saving = useMutation({
    mutationFn: save,
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ingredientsQueryKey });
      onSaved?.(saved);
      onClose();
    },
  });

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        saving.mutate(String(new FormData(event.currentTarget).get('name')));
      }}
    >
      <label className={styles.field}>
        Nombre
        <input name="name" className={styles.control} defaultValue={initialName} autoFocus autoComplete="off" />
      </label>
      {saving.isError && (
        <p role="alert" className={styles.error}>
          {messageFor(saving.error)}
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className={styles.save} disabled={saving.isPending}>
          Guardar
        </button>
        <button type="button" className={styles.cancel} onClick={onClose}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
