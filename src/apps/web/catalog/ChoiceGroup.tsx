import { useId } from 'react';
import styles from './CatalogForm.module.css';

const toggled = <T,>(all: readonly T[], chosen: readonly T[], value: T): T[] =>
  all.filter((option) => chosen.includes(option) !== (option === value));

interface ChoiceGroupProps<T extends string | number> {
  label: string;
  options: readonly T[];
  chosen: readonly T[];
  onlyOne?: boolean;
  textOf: (option: T) => string;
  nameOf?: (option: T) => string;
  onChange: (chosen: T[]) => void;
  hint?: string;
}

export function ChoiceGroup<T extends string | number>(props: ChoiceGroupProps<T>) {
  const { label, options, chosen, onlyOne, textOf, nameOf, onChange, hint } = props;
  const labelId = useId();
  const groupName = useId();

  return (
    <div className={styles.field}>
      <span id={labelId}>{label}</span>
      <div role={onlyOne ? 'radiogroup' : 'group'} aria-labelledby={labelId} className={styles.toggles}>
        {options.map((option) =>
          onlyOne ? (
            <label key={option} className={styles.toggle}>
              <input
                type="radio"
                name={groupName}
                className={styles.toggleInput}
                checked={chosen.includes(option)}
                aria-label={nameOf?.(option)}
                onChange={() => onChange([option])}
              />
              {textOf(option)}
            </label>
          ) : (
            <button
              key={option}
              type="button"
              className={styles.toggle}
              aria-pressed={chosen.includes(option)}
              aria-label={nameOf?.(option)}
              onClick={() => onChange(toggled(options, chosen, option))}
            >
              {textOf(option)}
            </button>
          ),
        )}
      </div>
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}
