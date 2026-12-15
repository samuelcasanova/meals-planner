import { useEffect, useId, useRef, useState } from 'react';
import type { Destination, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './MenuSemanal.module.css';
import { DestinationPicker } from './DestinationPicker.tsx';
import { ReplacementPicker } from './ReplacementPicker.tsx';
import { RuleWarnings } from './RuleWarnings.tsx';
import { SlotChangeRejectedError } from './SlotChangeRejectedError.ts';
import { formatDayHeading } from './weekLabels.ts';
import type { SlotAction } from './weekMenusApi.ts';

interface SlotPanelProps {
  slot: WeekMenuSlot;
  week: string;
  isChanging: boolean;
  onAction: (action: SlotAction) => Promise<unknown>;
  onReplace: (mealId: string) => Promise<unknown>;
  onMove: (to: Destination) => Promise<unknown>;
  onClose: () => void;
}

const slotTitles = { empty: 'Comemos fuera', unfilled: 'Sin opciones' } as const;

const rejectionMessages: Record<string, string> = {
  'no-meal-fits': 'No hay ningún plato que quepa en este hueco.',
  'meal-already-in-week': 'Ese plato ya está en la semana.',
  'meal-inactive': 'Ese plato está desactivado.',
};

export function SlotPanel({ slot, week, isChanging, onAction, onReplace, onMove, onClose }: SlotPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [failure, setFailure] = useState<string>();
  const [mode, setMode] = useState<'actions' | 'replace' | 'move'>('actions');
  const openedFrom = useRef<'replace' | 'move' | undefined>(undefined);
  const replaceButton = useRef<HTMLButtonElement>(null);
  const moveButton = useRef<HTMLButtonElement>(null);
  const openers = { replace: replaceButton, move: moveButton };

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (mode === 'actions' && openedFrom.current) openers[openedFrom.current].current?.focus();
  }, [mode]);

  const open = (next: 'replace' | 'move') => {
    setFailure(undefined);
    openedFrom.current = next;
    setMode(next);
  };

  const goBack = () => {
    setFailure(undefined);
    setMode('actions');
  };

  const attempt = async (change: () => Promise<unknown>) => {
    setFailure(undefined);
    try {
      await change();
      dialog.current?.close();
    } catch (error) {
      const code = error instanceof SlotChangeRejectedError ? error.code : undefined;
      setFailure((code && rejectionMessages[code]) || 'No se pudo cambiar el hueco.');
    }
  };

  const button = (action: SlotAction, label: string, primary = false) => (
    <button
      type="button"
      className={primary ? styles.primary : styles.secondary}
      disabled={isChanging}
      onClick={() => attempt(() => onAction(action))}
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
      <RuleWarnings warnings={slot.warnings} slot={slot} />
      {failure && <p role="alert">{failure}</p>}
      {mode === 'replace' && (
        <ReplacementPicker
          week={week}
          slot={slot}
          title={slot.state === 'meal' ? 'Cambiar por otro' : 'Elegir plato'}
          isChanging={isChanging}
          onUse={(mealId) => attempt(() => onReplace(mealId))}
          onBack={goBack}
        />
      )}
      {mode === 'move' && (
        <DestinationPicker
          week={week}
          slot={slot}
          isChanging={isChanging}
          onMoveTo={(destination) => attempt(() => onMove(destination))}
          onBack={goBack}
        />
      )}
      {mode === 'actions' && (
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>
            Cerrar
          </button>
          {slot.state === 'meal' && button(slot.pinned ? 'unpin' : 'pin', slot.pinned ? 'Quitar fijado' : 'Fijar')}
          <button ref={replaceButton} type="button" className={styles.secondary} onClick={() => open('replace')}>
            {slot.state === 'meal' ? 'Cambiar por otro' : 'Elegir plato'}
          </button>
          {slot.state === 'meal' && (
            <button ref={moveButton} type="button" className={styles.secondary} onClick={() => open('move')}>
              Mover a…
            </button>
          )}
          {slot.state !== 'empty' && button('empty', 'Comemos fuera')}
          {slot.state !== 'meal' && button('fill', 'Poner plato', true)}
        </div>
      )}
    </dialog>
  );
}
