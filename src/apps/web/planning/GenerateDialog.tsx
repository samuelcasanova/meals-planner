import { useEffect, useId, useRef } from 'react';
import styles from './MenuSemanal.module.css';

interface GenerateDialogProps {
  onConfirm: () => void;
  onClose: () => void;
}

export function GenerateDialog({ onConfirm, onClose }: GenerateDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.dialogTitle}>
        Generar otro menú
      </h2>
      <p>Se cambian todos los platos menos los fijados y los «Comemos fuera».</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>
          Cancelar
        </button>
        <button
          type="button"
          className={styles.primary}
          onClick={() => {
            onConfirm();
            dialog.current?.close();
          }}
        >
          Generar
        </button>
      </div>
    </dialog>
  );
}
