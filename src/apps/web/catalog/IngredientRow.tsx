import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Ingredient, IngredientErrorCode } from '../../contracts/ingredients.ts';
import styles from './CatalogScreen.module.css';
import { IngredientForm } from './IngredientForm.tsx';
import { IngredientRejectedError } from './IngredientRejectedError.ts';
import { ingredientsQueryKey, removeIngredient, renameIngredient } from './ingredientsApi.ts';

const removalMessages: Partial<Record<IngredientErrorCode, string>> = {
  'ingredient-in-use': 'No se puede eliminar: hay platos que lo usan.',
  'ingredient-not-found': 'Ese ingrediente ya no está en la lista.',
};

const removalMessageFor = (error: Error) =>
  (error instanceof IngredientRejectedError && error.code && removalMessages[error.code]) ||
  'No se pudo eliminar el ingrediente.';

export function IngredientRow({ ingredient }: { ingredient: Ingredient }) {
  const [isRenaming, setIsRenaming] = useState(false);
  const queryClient = useQueryClient();
  const removing = useMutation({
    mutationFn: () => removeIngredient(ingredient.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ingredientsQueryKey }),
  });

  return (
    <li className={styles.row}>
      {isRenaming ? (
        <div className={styles.editor}>
          <IngredientForm
            initialName={ingredient.name}
            save={(name) => renameIngredient(ingredient.id, { name })}
            onClose={() => setIsRenaming(false)}
          />
        </div>
      ) : (
        <>
          <span className={styles.name}>{ingredient.name}</span>
          <button
            type="button"
            className={styles.rowAction}
            aria-label={`Renombrar ${ingredient.name}`}
            onClick={() => setIsRenaming(true)}
          >
            Renombrar
          </button>
          <button
            type="button"
            className={styles.rowAction}
            aria-label={`Eliminar ${ingredient.name}`}
            disabled={removing.isPending}
            onClick={() => removing.mutate()}
          >
            Eliminar
          </button>
          {removing.isError && (
            <p role="alert" className={styles.rowError}>
              {removalMessageFor(removing.error)}
            </p>
          )}
        </>
      )}
    </li>
  );
}
