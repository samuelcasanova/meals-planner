import { useEffect, useId, useRef } from 'react';
import type { WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './MenuSemanal.module.css';
import { formatDayHeading } from './weekLabels.ts';
import type { SlotAction } from './weekMenusApi.ts';

interface SlotPanelProps {
  slot: WeekMenuSlot;
  onAction: (action: SlotAction) => void;
  onClose: () => void;
}

export function SlotPanel({ slot, onAction, onClose }: SlotPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const act = (action: SlotAction) => {
    onAction(action);
    dialog.current?.close();
  };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.dialogTitle}>
        {slot.meal?.name}
      </h2>
      <p className={styles.dialogDetail}>
        {formatDayHeading(slot.date)} · {mealtimeLabels[slot.mealtime]}
      </p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>
          Cerrar
        </button>
        {slot.pinned ? (
          <button type="button" className={styles.primary} onClick={() => act('unpin')}>
            Quitar fijado
          </button>
        ) : (
          <button type="button" className={styles.primary} onClick={() => act('pin')}>
            Fijar
          </button>
        )}
      </div>
    </dialog>
  );
}
