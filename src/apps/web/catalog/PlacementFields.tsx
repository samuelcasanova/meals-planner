import { placementSchema, repeatGapValues, type Placement } from '../../contracts/meals.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import styles from './CatalogForm.module.css';
import { ChoiceGroup } from './ChoiceGroup.tsx';
import { monthLabels, weekdayLabels } from './calendarLabels.ts';
import { describeSlot, fixedSlotOf, type FixedSlot } from './fixedSlot.ts';

const mealtimeOptions = placementSchema.shape.mealtimes.element.options;
const weekdayOptions = placementSchema.shape.weekdays.element.options;
const allMonths = monthLabels.map(({ month }) => month);

const isAllYear = (months: number) => months === 0 || months === allMonths.length;

const seasonText = (months: number) =>
  isAllYear(months)
    ? 'Todo el año.'
    : `Sale ${months} ${months === 1 ? 'mes' : 'meses'} al año; el resto no se propone.`;

const single = <T,>(chosen: T[]): T[] => (chosen.length === 1 ? chosen : []);

const weeklyText = (slot: FixedSlot, seasonMonths: number, takenBy?: string): string => {
  if (takenBy) {
    const day = weekdayLabels[slot.weekday].full.toLowerCase();
    const mealtime = mealtimeLabels[slot.mealtime].toLowerCase();
    return `El ${day} en la ${mealtime} ya sale ${takenBy} todas las semanas.`;
  }
  const ofItsSeason = isAllYear(seasonMonths) ? '' : ' de su temporada';
  return `Sale todas las semanas${ofItsSeason}: ${describeSlot(slot).toLowerCase()}.`;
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
  const slot = fixedSlotOf(placement);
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
      <ChoiceGroup
        label="Comida o cena"
        options={mealtimeOptions}
        chosen={placement.mealtimes}
        onlyOne={placement.fixed}
        textOf={(mealtime) => mealtimeLabels[mealtime]}
        onChange={(mealtimes) => onChange({ ...placement, mealtimes })}
      />
      <ChoiceGroup
        label={placement.fixed ? 'Día' : 'Días'}
        options={weekdayOptions}
        chosen={placement.weekdays}
        onlyOne={placement.fixed}
        textOf={(weekday) => weekdayLabels[weekday].short}
        nameOf={(weekday) => weekdayLabels[weekday].full}
        onChange={(weekdays) => onChange({ ...placement, weekdays })}
      />
      {slot && (
        <span role="status" className={takenBy ? styles.error : styles.hint}>
          {weeklyText(slot, placement.season.length, takenBy)}
        </span>
      )}
      <ChoiceGroup
        label="Temporada"
        options={allMonths}
        chosen={placement.season}
        textOf={(month) => monthLabels[month - 1]!.short}
        nameOf={(month) => monthLabels[month - 1]!.full}
        onChange={(season) => onChange({ ...placement, season })}
        hint={seasonText(placement.season.length)}
      />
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
