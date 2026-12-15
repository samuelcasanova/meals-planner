import { useEffect, useId, useRef, useState } from 'react';
import type { WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './MenuSemanal.module.css';
import { RuleWarnings } from './RuleWarnings.tsx';
import { SlotChangeRejectedError } from './SlotChangeRejectedError.ts';
import { formatDayHeading } from './weekLabels.ts';
import type { SlotAction } from './weekMenusApi.ts';

interface SlotPanelProps {
  slot: WeekMenuSlot;
  isChanging: boolean;
  onAction: (action: SlotAction) => Promise<unknown>;
  onClose: () => void;
}

const slotTitles = { empty: 'Comemos fuera', unfilled: 'Sin opciones' } as const;

export function SlotPanel({ slot, isChanging, onAction, onClose }: SlotPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const act = async (action: SlotAction) => {
    setFailure(undefined);
    try {
      await onAction(action);
      dialog.current?.close();
    } catch (error) {
      const noMealFits = error instanceof SlotChangeRejectedError && error.code === 'no-meal-fits';
      setFailure(noMealFits ? 'No hay ningún plato que quepa en este hueco.' : 'No se pudo cambiar el hueco.');
    }
  };

  const button = (action: SlotAction, label: string, primary = false) => (
    <button
      type="button"
      className={primary ? styles.primary : styles.secondary}
      disabled={isChanging}
      onClick={() => act(action)}
    >
      {label}
    </button>
  );

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.dialogTitle}>
        {slot.state === 'meal' ? slot.meal?.name : slotTitles[slot.state]}
      </h2>
      <p className={styles.dialogDetail}>
        {formatDayHeading(slot.date)} · {mealtimeLabels[slot.mealtime]}
      </p>
      <RuleWarnings slot={slot} />
      {failure && <p role="alert">{failure}</p>}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>
          Cerrar
        </button>
        {slot.state === 'meal' && button(slot.pinned ? 'unpin' : 'pin', slot.pinned ? 'Quitar fijado' : 'Fijar')}
        {slot.state !== 'empty' && button('empty', 'Comemos fuera')}
        {slot.state !== 'meal' && button('fill', 'Poner plato', true)}
      </div>
    </dialog>
  );
}
