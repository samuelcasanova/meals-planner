import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { Destination, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './MenuSemanal.module.css';
import { RuleWarnings } from './RuleWarnings.tsx';
import { formatDayHeading } from './weekLabels.ts';
import { destinationsQueryKey, fetchDestinations } from './weekMenusApi.ts';

interface DestinationPickerProps {
  week: string;
  slot: WeekMenuSlot;
  isChanging: boolean;
  onMoveTo: (destination: Destination) => void;
  onBack: () => void;
}

const stateLabels = { empty: 'Comemos fuera', unfilled: 'Sin opciones' } as const;

function DestinationRow({
  destination,
  slot,
  disabled,
  onMoveTo,
}: {
  destination: Destination;
  slot: WeekMenuSlot;
  disabled: boolean;
  onMoveTo: () => void;
}) {
  const day = formatDayHeading(destination.date);
  const when = `${day} · ${mealtimeLabels[destination.mealtime]}`;
  return (
    <li className={styles.choice}>
      <span className={styles.choiceText}>
        <span className={styles.reason}>{when}</span>
        <span className={styles.mealName}>
          {destination.meal ? destination.meal.name : stateLabels[destination.state as keyof typeof stateLabels]}
        </span>
        <RuleWarnings warnings={destination.movedWarnings} slot={destination} owner={slot.meal?.name} />
        <RuleWarnings warnings={destination.swappedWarnings} slot={slot} owner={destination.meal?.name} />
      </span>
      <button
        type="button"
        className={styles.secondary}
        aria-label={`Aquí: ${day.toLowerCase()}, ${mealtimeLabels[destination.mealtime].toLowerCase()}`}
        disabled={disabled}
        onClick={onMoveTo}
      >
        Aquí
      </button>
    </li>
  );
}

export function DestinationPicker({ week, slot, isChanging, onMoveTo, onBack }: DestinationPickerProps) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const destinations = useQuery({
    queryKey: destinationsQueryKey(week, slot),
    queryFn: () => fetchDestinations(week, slot),
    staleTime: Infinity,
    gcTime: 0,
  });

  return (
    <section aria-label="Mover a…">
      <h3 ref={title} tabIndex={-1} className={styles.pickerTitle}>
        Mover a…
      </h3>
      {destinations.isPending && <p>Cargando huecos…</p>}
      {destinations.isError && <p role="alert">No se pudieron cargar los huecos.</p>}
      <ul className={styles.choices}>
        {destinations.data?.map((destination) => (
          <DestinationRow
            key={`${destination.date} ${destination.mealtime}`}
            destination={destination}
            slot={slot}
            disabled={isChanging}
            onMoveTo={() => onMoveTo(destination)}
          />
        ))}
      </ul>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondary} onClick={onBack}>
          Volver
        </button>
      </div>
    </section>
  );
}
