import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { Suggestion, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import styles from './MenuSemanal.module.css';
import { useDebouncedValue } from '../shared/useDebouncedValue.ts';
import { RuleWarnings } from './RuleWarnings.tsx';
import { formatSuggestionReason } from './weekLabels.ts';
import { fetchReplacements, fetchSuggestions, replacementsQueryKey, suggestionsQueryKey } from './weekMenusApi.ts';

const searchDelayInMilliseconds = 300;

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

function Choices({
  suggestions,
  slot,
  disabled,
  onUse,
}: {
  suggestions: Suggestion[];
  slot: WeekMenuSlot;
  disabled: boolean;
  onUse: (mealId: string) => void;
}) {
  return (
    <ul className={styles.choices}>
      {suggestions.map((suggestion) => (
        <Choice
          key={suggestion.meal.id}
          suggestion={suggestion}
          slot={slot}
          disabled={disabled}
          onUse={() => onUse(suggestion.meal.id)}
        />
      ))}
    </ul>
  );
}

export function ReplacementPicker({ week, slot, title, isChanging, onUse, onBack }: ReplacementPickerProps) {
  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim(), searchDelayInMilliseconds);
  const suggestions = useQuery({
    queryKey: suggestionsQueryKey(week, slot),
    queryFn: () => fetchSuggestions(week, slot),
    staleTime: Infinity,
    gcTime: 0,
  });
  const found = useQuery({
    queryKey: replacementsQueryKey(week, slot, search),
    queryFn: () => fetchReplacements(week, slot, search),
    enabled: search !== '',
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 0,
  });

  return (
    <section aria-label={title}>
      <h3 className={styles.pickerTitle}>{title}</h3>
      {suggestions.isPending && <p>Buscando platos…</p>}
      {suggestions.isError && <p role="alert">No se pudieron cargar las sugerencias.</p>}
      {suggestions.data?.length === 0 && <p>No hay platos que sugerir.</p>}
      {suggestions.data && <Choices suggestions={suggestions.data} slot={slot} disabled={isChanging} onUse={onUse} />}
      <input
        type="search"
        className={styles.search}
        aria-label="Buscar plato"
        placeholder="Buscar plato"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {search !== '' && found.isError && <p role="alert">No se pudo buscar.</p>}
      {search !== '' && found.data?.length === 0 && <p>Ningún plato coincide con «{search}».</p>}
      {search !== '' && found.data && (
        <Choices suggestions={found.data} slot={slot} disabled={isChanging} onUse={onUse} />
      )}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondary} onClick={onBack}>
          Volver
        </button>
      </div>
    </section>
  );
}
