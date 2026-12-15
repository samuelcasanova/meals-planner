import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { MealErrorCode } from '../../contracts/meals.ts';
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
      await queryClient.invalidateQueries({ queryKey: mealsQueryKey });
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
      {asking && <DeleteMealDialog onConfirm={() => removing.mutate()} onClose={() => setAsking(false)} />}
    </>
  );
}

function DeleteMealDialog({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.sectionTitle}>
        Eliminar plato
      </h2>
      <p>Se borra del catálogo. No se puede deshacer. Si solo quieres dejar de verlo en los menús, desactívalo.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.cancel} onClick={() => dialog.current?.close()}>
          Cancelar
        </button>
        <button
          type="button"
          className={styles.save}
          onClick={() => {
            onConfirm();
            dialog.current?.close();
          }}
        >
          Eliminar
        </button>
      </div>
    </dialog>
  );
}
