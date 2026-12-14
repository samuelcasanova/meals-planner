import { useId } from 'react';
import { placementSchema, repeatGapValues, type Placement } from '../../contracts/meals.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './CatalogForm.module.css';
import { monthLabels, weekdayLabels } from './calendarLabels.ts';

const mealtimeOptions = placementSchema.shape.mealtimes.element.options;
const weekdayOptions = placementSchema.shape.weekdays.element.options;
const allMonths = monthLabels.map(({ month }) => month);

const toggled = <T,>(all: readonly T[], chosen: readonly T[], value: T): T[] =>
  all.filter((option) => chosen.includes(option) !== (option === value));

const seasonText = (months: number) =>
  months === 0 || months === allMonths.length
    ? 'Todo el año.'
    : `Sale ${months} ${months === 1 ? 'mes' : 'meses'} al año; el resto no se propone.`;

export const draftOf = (placement: Placement): Placement => ({
  ...placement,
  season: placement.season.length === 0 ? allMonths : placement.season,
});

export const placementOf = (draft: Placement): Placement => ({
  ...draft,
  season: draft.season.length === allMonths.length ? [] : draft.season,
});

interface PlacementFieldsProps {
  placement: Placement;
  onChange: (placement: Placement) => void;
}

export function PlacementFields({ placement, onChange }: PlacementFieldsProps) {
  const ids = { mealtimes: useId(), weekdays: useId(), season: useId() };

  return (
    <>
      <div className={styles.field}>
        <span id={ids.mealtimes}>Comida o cena</span>
        <div role="group" aria-labelledby={ids.mealtimes} className={styles.toggles}>
          {mealtimeOptions.map((mealtime) => (
            <button
              key={mealtime}
              type="button"
              className={styles.toggle}
              aria-pressed={placement.mealtimes.includes(mealtime)}
              onClick={() =>
                onChange({ ...placement, mealtimes: toggled(mealtimeOptions, placement.mealtimes, mealtime) })
              }
            >
              {mealtimeLabels[mealtime]}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.field}>
        <span id={ids.weekdays}>Días</span>
        <div role="group" aria-labelledby={ids.weekdays} className={styles.toggles}>
          {weekdayOptions.map((weekday) => (
            <button
              key={weekday}
              type="button"
              className={styles.toggle}
              aria-pressed={placement.weekdays.includes(weekday)}
              aria-label={weekdayLabels[weekday].full}
              onClick={() => onChange({ ...placement, weekdays: toggled(weekdayOptions, placement.weekdays, weekday) })}
            >
              {weekdayLabels[weekday].short}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.field}>
        <span id={ids.season}>Temporada</span>
        <div role="group" aria-labelledby={ids.season} className={styles.toggles}>
          {monthLabels.map(({ month, short, full }) => (
            <button
              key={month}
              type="button"
              className={styles.toggle}
              aria-pressed={placement.season.includes(month)}
              aria-label={full}
              onClick={() => onChange({ ...placement, season: toggled(allMonths, placement.season, month) })}
            >
              {short}
            </button>
          ))}
        </div>
        <span className={styles.hint}>{seasonText(placement.season.length)}</span>
      </div>
      <label className={styles.field}>
        No repetir hasta pasadas
        <select
          className={styles.control}
          value={placement.repeatGap}
          onChange={(event) => onChange({ ...placement, repeatGap: Number(event.target.value) })}
        >
          {repeatGapValues.map((weeks) => (
            <option key={weeks} value={weeks}>
              {weeks} {weeks === 1 ? 'semana' : 'semanas'}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
