import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { OpenWeekMenus, WeekMenu, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { categoryLabels } from '../shared/categories.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import { GenerateDialog } from './GenerateDialog.tsx';
import { SlotPanel } from './SlotPanel.tsx';
import styles from './MenuSemanal.module.css';
import { formatDayHeading, formatWeekRange } from './weekLabels.ts';
import {
  changeSlot,
  fetchOpenWeekMenus,
  generateWeekMenu,
  openWeekMenusQueryKey,
  type SlotAction,
} from './weekMenusApi.ts';

type WhichWeek = keyof OpenWeekMenus;

const weekNames: Record<WhichWeek, string> = { current: 'Semana actual', next: 'Semana siguiente' };

function missingMealsNotice(unfilled: number): string {
  const holes = unfilled === 1 ? '1 hueco sin opciones' : `${unfilled} huecos sin opciones`;
  return `${holes}. Añade platos o amplía dónde pueden ir.`;
}

function SlotRow({ slot, onOpen }: { slot: WeekMenuSlot; onOpen: () => void }) {
  return (
    <li className={styles.slot}>
      <button type="button" className={styles.slotButton} onClick={onOpen}>
        <span className={styles.mealtime}>{mealtimeLabels[slot.mealtime]}</span>
        {slot.meal ? (
          <>
            <span className={styles.mealName}>{slot.meal.name}</span>
            {slot.pinned && (
              <span className={styles.pinned}>
                <span aria-hidden="true">📌 </span>fijado
              </span>
            )}
            <span className={styles.category}>{categoryLabels[slot.meal.category as keyof typeof categoryLabels]}</span>
          </>
        ) : (
          <span className={styles.unfilled}>{slot.state === 'empty' ? 'Comemos fuera' : 'Sin opciones'}</span>
        )}
      </button>
    </li>
  );
}

function Days({ menu, onOpen }: { menu: WeekMenu; onOpen: (slot: WeekMenuSlot) => void }) {
  const days = Map.groupBy(menu.slots, (slot) => slot.date);
  return (
    <ul className={styles.days} aria-label="Días de la semana">
      {[...days].map(([date, slots]) => (
        <li key={date} className={styles.day}>
          <h2 className={styles.dayHeading}>{formatDayHeading(date)}</h2>
          <ul className={styles.slots}>
            {slots.map((slot) => (
              <SlotRow key={slot.mealtime} slot={slot} onOpen={() => onOpen(slot)} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function MenuSemanal() {
  const [which, setWhich] = useState<WhichWeek>('current');
  const [confirming, setConfirming] = useState(false);
  const [opened, setOpened] = useState<Pick<WeekMenuSlot, 'date' | 'mealtime'>>();
  const queryClient = useQueryClient();
  const weeks = useQuery({ queryKey: openWeekMenusQueryKey, queryFn: fetchOpenWeekMenus });
  const generate = useMutation({
    mutationFn: generateWeekMenu,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: openWeekMenusQueryKey }),
  });

  const slotChange = useMutation({
    mutationFn: ({ slot, action }: { slot: Pick<WeekMenuSlot, 'date' | 'mealtime'>; action: SlotAction }) =>
      changeSlot(shown!.week, slot, action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: openWeekMenusQueryKey }),
  });

  const shown = weeks.data?.[which];
  const openedSlot = shown?.menu?.slots.find((slot) => slot.date === opened?.date && slot.mealtime === opened.mealtime);
  const unfilled = shown?.menu?.slots.filter((slot) => slot.state === 'unfilled').length ?? 0;

  return (
    <>
      <h1 className={styles.title}>Menú semanal</h1>
      <div role="group" aria-label="Semana" className={styles.toggle}>
        {(Object.keys(weekNames) as WhichWeek[]).map((option) => (
          <button
            key={option}
            type="button"
            className={styles.chip}
            aria-pressed={which === option}
            onClick={() => setWhich(option)}
          >
            {weekNames[option]}
          </button>
        ))}
      </div>
      {weeks.isError && <p role="alert">No se pudo cargar el menú.</p>}
      {shown && (
        <>
          <p className={styles.range}>{formatWeekRange(shown.week)}</p>
          {which === 'next' && (
            <button
              type="button"
              className={styles.primary}
              disabled={generate.isPending}
              onClick={() => (shown.menu ? setConfirming(true) : generate.mutate(shown.week))}
            >
              {shown.menu ? 'Generar otro menú' : 'Generar menú'}
            </button>
          )}
          {generate.isError && <p role="alert">No se pudo generar el menú.</p>}
          {shown.menu ? (
            <>
              <p className={styles.draft}>Borrador.</p>
              {unfilled > 0 && <p className={styles.notice}>{missingMealsNotice(unfilled)}</p>}
              <Days menu={shown.menu} onOpen={setOpened} />
            </>
          ) : (
            <p className={styles.empty}>Todavía no hay menú</p>
          )}
        </>
      )}
      {openedSlot && (
        <SlotPanel
          slot={openedSlot}
          isChanging={slotChange.isPending}
          onAction={(action) => slotChange.mutateAsync({ slot: openedSlot, action })}
          onClose={() => setOpened(undefined)}
        />
      )}
      {confirming && shown && (
        <GenerateDialog onConfirm={() => generate.mutate(shown.week)} onClose={() => setConfirming(false)} />
      )}
    </>
  );
}
