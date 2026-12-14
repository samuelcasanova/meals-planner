import { useQuery } from '@tanstack/react-query';
import { useId, useState, type KeyboardEvent } from 'react';
import type { Ingredient } from '../../contracts/ingredients.ts';
import styles from './CatalogForm.module.css';
import { fetchIngredients, ingredientsQueryKey } from './ingredientsApi.ts';

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

type Choice = { kind: 'ingredient'; ingredient: Ingredient } | { kind: 'create'; name: string };

interface IngredientPickerProps {
  chosen: Ingredient[];
  onChange: (chosen: Ingredient[]) => void;
  onCreate: (name: string) => void;
}

export function IngredientPicker({ chosen, onChange, onCreate }: IngredientPickerProps) {
  const listed = useQuery({ queryKey: ingredientsQueryKey, queryFn: fetchIngredients });
  const [text, setText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listboxId = useId();

  const inList = listed.data ?? [];
  const choices: Choice[] = inList
    .filter(
      (ingredient) =>
        !chosen.some((alreadyChosen) => alreadyChosen.id === ingredient.id) &&
        fold(ingredient.name).includes(fold(text)),
    )
    .map((ingredient) => ({ kind: 'ingredient', ingredient }));
  const typedName = text.trim();
  if (typedName !== '' && !inList.some((ingredient) => fold(ingredient.name) === fold(typedName))) {
    choices.push({ kind: 'create', name: typedName });
  }
  const isShown = isOpen && choices.length > 0;
  const optionId = (index: number) => `${listboxId}-${index}`;

  const choose = (choice: Choice) => {
    if (choice.kind === 'ingredient') onChange([...chosen, choice.ingredient]);
    else onCreate(choice.name);
    setText('');
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(isShown ? Math.min(activeIndex + 1, choices.length - 1) : 0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const active = choices[activeIndex];
      if (isShown && active) choose(active);
    } else if (event.key === 'Escape') {
      if (isShown) event.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <>
      {chosen.length > 0 && (
        <ul className={styles.chips} aria-label="Ingredientes del plato">
          {chosen.map((ingredient) => (
            <li key={ingredient.id} className={styles.chip}>
              {ingredient.name}
              <button
                type="button"
                className={styles.chipRemove}
                aria-label={`Quitar ${ingredient.name}`}
                onClick={() => onChange(chosen.filter(({ id }) => id !== ingredient.id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.picker}>
        <input
          role="combobox"
          className={styles.control}
          aria-label="Añadir ingrediente"
          aria-autocomplete="list"
          aria-expanded={isShown}
          aria-controls={listboxId}
          aria-activedescendant={isShown && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          placeholder="Añadir ingrediente"
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => setIsOpen(false)}
        />
        {isShown && (
          <ul role="listbox" id={listboxId} aria-label="Ingredientes de la lista" className={styles.listbox}>
            {choices.map((choice, index) => (
              <li
                key={choice.kind === 'ingredient' ? choice.ingredient.id : 'create'}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                className={styles.option}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(choice)}
              >
                {choice.kind === 'ingredient' ? choice.ingredient.name : `Crear «${choice.name}»`}
              </li>
            ))}
          </ul>
        )}
      </div>
      {listed.isError && <p role="alert">No se pudieron cargar los ingredientes.</p>}
    </>
  );
}
