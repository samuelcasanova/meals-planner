import { useId } from 'react';
import { placementSchema, repeatGapValues, type Placement } from '../../contracts/meals.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './CatalogForm.module.css';
import { SlotChoices } from './SlotChoices.tsx';
import { describeSlot, monthLabels, weekdayLabels } from './calendarLabels.ts';

const mealtimeOptions = placementSchema.shape.mealtimes.element.options;
const weekdayOptions = placementSchema.shape.weekdays.element.options;
const allMonths = monthLabels.map(({ month }) => month);

const toggled = <T,>(all: readonly T[], chosen: readonly T[], value: T): T[] =>
  all.filter((option) => chosen.includes(option) !== (option === value));

const seasonText = (months: number) =>
  months === 0 || months === allMonths.length
    ? 'Todo el año.'
    : `Sale ${months} ${months === 1 ? 'mes' : 'meses'} al año; el resto no se propone.`;

const single = <T,>(chosen: T[]): T[] => (chosen.length === 1 ? chosen : []);

const mealtimePhrases = { lunch: 'en la comida', dinner: 'en la cena' };

const weeklyText = ({ fixed, mealtimes, weekdays, season }: Placement, takenBy?: string): string | undefined => {
  const [mealtime] = mealtimes;
  const [weekday] = weekdays;
  if (!fixed || !mealtime || !weekday) return undefined;
  if (takenBy) {
    const day = weekdayLabels[weekday].full.toLowerCase();
    return `El ${day} ${mealtimePhrases[mealtime]} ya sale ${takenBy} todas las semanas.`;
  }
  const hasSeason = season.length > 0 && season.length < allMonths.length;
  const slot = describeSlot(weekday, mealtime).toLowerCase();
  return `Sale todas las semanas${hasSeason ? ' de su temporada' : ''}: ${slot}.`;
};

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
  takenBy?: string;
  onChange: (placement: Placement) => void;
}

export function PlacementFields({ placement, takenBy, onChange }: PlacementFieldsProps) {
  const seasonId = useId();
  const weekly = weeklyText(placement, takenBy);
  const setFixed = (fixed: boolean) =>
    onChange(
      fixed
        ? { ...placement, fixed, mealtimes: single(placement.mealtimes), weekdays: single(placement.weekdays) }
        : { ...placement, fixed },
    );

  return (
    <>
      <label className={styles.check}>
        <input type="checkbox" checked={placement.fixed} onChange={(event) => setFixed(event.target.checked)} />
        Todas las semanas
      </label>
      <SlotChoices
        label="Comida o cena"
        options={mealtimeOptions}
        chosen={placement.mealtimes}
        onlyOne={placement.fixed}
        textOf={(mealtime) => mealtimeLabels[mealtime]}
        onChange={(mealtimes) => onChange({ ...placement, mealtimes })}
      />
      <SlotChoices
        label={placement.fixed ? 'Día' : 'Días'}
        options={weekdayOptions}
        chosen={placement.weekdays}
        onlyOne={placement.fixed}
        textOf={(weekday) => weekdayLabels[weekday].short}
        nameOf={(weekday) => weekdayLabels[weekday].full}
        onChange={(weekdays) => onChange({ ...placement, weekdays })}
      />
      {weekly && (
        <span role="status" className={takenBy ? styles.error : styles.hint}>
          {weekly}
        </span>
      )}
      <div className={styles.field}>
        <span id={seasonId}>Temporada</span>
        <div role="group" aria-labelledby={seasonId} className={styles.toggles}>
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
      {!placement.fixed && (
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
      )}
    </>
  );
}
