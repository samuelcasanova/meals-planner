import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmDialog } from '../shared/ConfirmDialog.tsx';
import styles from './Compra.module.css';
import { clearShoppingList, shoppingListQueryKey } from './shoppingListApi.ts';

const notCopiedWarning = (count: number) =>
  count === 1 ? 'Queda 1 ingrediente sin copiar.' : `Quedan ${count} ingredientes sin copiar.`;

export function ClearList({ notCopied }: { notCopied: number }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const queryClient = useQueryClient();
  const clearing = useMutation({
    mutationFn: clearShoppingList,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shoppingListQueryKey }),
  });

  return (
    <>
      <button
        type="button"
        className={styles.clear}
        disabled={clearing.isPending}
        onClick={() => setIsConfirming(true)}
      >
        Vaciar lista
      </button>
      {clearing.isError && <p role="alert">No se pudo vaciar la lista.</p>}
      {isConfirming && (
        <ConfirmDialog
          title="¿Vaciar la lista?"
          confirmLabel="Vaciar"
          onConfirm={() => clearing.mutate()}
          onClose={() => setIsConfirming(false)}
        >
          {notCopied > 0 && <p>{notCopiedWarning(notCopied)}</p>}
          <p>Los ingredientes desaparecen de la lista y no se puede deshacer.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
