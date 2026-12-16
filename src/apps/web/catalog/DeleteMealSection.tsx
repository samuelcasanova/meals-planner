import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { MealErrorCode } from '../../contracts/meals.ts';
import { ConfirmDialog } from '../shared/ConfirmDialog.tsx';
import styles from './CatalogForm.module.css';
import { MealRejectedError } from './MealRejectedError.ts';
import { mealsQueryKey, removeMeal } from './mealsApi.ts';

const refusalMessages: Partial<Record<MealErrorCode, string>> = {
  'meal-served': 'Este plato está en un menú confirmado y no se puede eliminar. Puedes desactivarlo.',
  'meal-in-open-week': 'Este plato está en el borrador de una semana abierta. Cámbialo allí antes de eliminarlo.',
  'meal-not-found': 'Ese plato ya no está en el catálogo.',
};

const messageFor = (error: Error) =>
  (error instanceof MealRejectedError && error.code && refusalMessages[error.code]) || 'No se pudo eliminar el plato.';

export function DeleteMealSection({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const removing = useMutation({
    mutationFn: () => removeMeal(id),
    onSuccess: async () => {
      // This form still watches the deleted meal: refetching it would retry a 404 for seconds before leaving.
      await queryClient.invalidateQueries({ queryKey: mealsQueryKey, refetchType: 'none' });
      await navigate('/platos');
    },
  });

  return (
    <>
      <button type="button" className={styles.cancel} disabled={removing.isPending} onClick={() => setAsking(true)}>
        Eliminar plato
      </button>
      {removing.isError && (
        <p role="alert" className={styles.error}>
          {messageFor(removing.error)}
        </p>
      )}
      {asking && (
        <ConfirmDialog
          title="Eliminar plato"
          confirmLabel="Eliminar"
          onConfirm={() => removing.mutate()}
          onClose={() => setAsking(false)}
        >
          <p>Se borra del catálogo. No se puede deshacer. Si solo quieres dejar de verlo en los menús, desactívalo.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
