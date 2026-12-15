import { useQuery } from '@tanstack/react-query';
import type { Suggestion, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import styles from './MenuSemanal.module.css';
import { RuleWarnings } from './RuleWarnings.tsx';
import { formatSuggestionReason } from './weekLabels.ts';
import { fetchSuggestions, suggestionsQueryKey } from './weekMenusApi.ts';

interface ReplacementPickerProps {
  week: string;
  slot: WeekMenuSlot;
  title: string;
  isChanging: boolean;
  onUse: (mealId: string) => void;
  onBack: () => void;
}

function Choice({
  suggestion,
  slot,
  disabled,
  onUse,
}: {
  suggestion: Suggestion;
  slot: WeekMenuSlot;
  disabled: boolean;
  onUse: () => void;
}) {
  return (
    <li className={styles.choice}>
      <span className={styles.choiceText}>
        <span className={styles.mealName}>{suggestion.meal.name}</span>
        {suggestion.warnings.length > 0 ? (
          <RuleWarnings warnings={suggestion.warnings} slot={slot} />
        ) : (
          <span className={styles.reason}>{formatSuggestionReason(suggestion)}</span>
        )}
      </span>
      <button
        type="button"
        className={styles.secondary}
        aria-label={`Usar ${suggestion.meal.name}`}
        disabled={disabled}
        onClick={onUse}
      >
        Usar
      </button>
    </li>
  );
}

export function ReplacementPicker({ week, slot, title, isChanging, onUse, onBack }: ReplacementPickerProps) {
  const suggestions = useQuery({
    queryKey: suggestionsQueryKey(week, slot),
    queryFn: () => fetchSuggestions(week, slot),
    staleTime: Infinity,
    gcTime: 0,
  });

  return (
    <section aria-label={title}>
      <h3 className={styles.pickerTitle}>{title}</h3>
      {suggestions.isPending && <p>Buscando platos…</p>}
      {suggestions.isError && <p role="alert">No se pudieron cargar las sugerencias.</p>}
      {suggestions.data?.length === 0 && <p>No hay platos que sugerir.</p>}
      <ul className={styles.choices}>
        {suggestions.data?.map((suggestion) => (
          <Choice
            key={suggestion.meal.id}
            suggestion={suggestion}
            slot={slot}
            disabled={isChanging}
            onUse={() => onUse(suggestion.meal.id)}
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
