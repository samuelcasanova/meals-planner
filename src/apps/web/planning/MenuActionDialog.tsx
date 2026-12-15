import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './MenuSemanal.module.css';

interface MenuActionDialogProps {
  title: string;
  confirmLabel: string;
  children: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export function MenuActionDialog({ title, confirmLabel, children, onConfirm, onClose }: MenuActionDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.dialogTitle}>
        {title}
      </h2>
      {children}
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
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
