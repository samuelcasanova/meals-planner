import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { mealSchema, type Placement } from '../../contracts/meals.ts';
import { describeMealtimes } from '../shared/mealtimes.ts';
import { useDebouncedValue } from '../shared/useDebouncedValue.ts';
import { categoryLabels } from '../shared/categories.ts';
import { describeSlot } from './calendarLabels.ts';
import { fetchMeals, mealListQueryKey, wholeCatalog, type MealFilter } from './mealsApi.ts';
import styles from './CatalogScreen.module.css';

const searchDelayInMilliseconds = 300;
const categories = mealSchema.shape.category.options;

const describePlacement = ({ fixed, mealtimes, weekdays }: Placement): string => {
  const [mealtime] = mealtimes;
  const [weekday] = weekdays;
  return fixed && mealtime && weekday
    ? `${describeSlot(weekday, mealtime)} · todas las semanas`
    : describeMealtimes(mealtimes);
};

export function Platos() {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<MealFilter['category']>();
  const filter: MealFilter = { search: useDebouncedValue(text, searchDelayInMilliseconds), category };
  const meals = useQuery({
    queryKey: mealListQueryKey(filter),
    queryFn: () => fetchMeals(filter),
    placeholderData: keepPreviousData,
  });
  const catalog = useQuery({ queryKey: mealListQueryKey(wholeCatalog), queryFn: () => fetchMeals(wholeCatalog) });

  return (
    <>
      <p className={styles.subtitle}>La lista cerrada de la que sale el menú</p>
      <div className={styles.heading}>
        <h1 className={styles.title}>Platos</h1>
        <div className={styles.actions}>
          <Link className={styles.link} to="/ingredientes">
            Ingredientes
          </Link>
          <Link className={styles.add} to="/platos/nuevo">
            Añadir plato
          </Link>
        </div>
      </div>
      <input
        type="search"
        className={styles.search}
        aria-label="Buscar plato o ingrediente"
        placeholder="Buscar plato o ingrediente"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div role="group" aria-label="Filtrar por tipo" className={styles.chips}>
        <button
          type="button"
          className={styles.chip}
          aria-pressed={category === undefined}
          onClick={() => setCategory(undefined)}
        >
          Todos
        </button>
        {categories.map((option) => (
          <button
            key={option}
            type="button"
            className={styles.chip}
            aria-pressed={category === option}
            onClick={() => setCategory(option)}
          >
            {categoryLabels[option]}
          </button>
        ))}
      </div>
      {meals.isError && <p role="alert">No se pudieron cargar los platos.</p>}
      {meals.data?.length === 0 && (
        <p className={styles.empty}>
          {catalog.data?.length === 0 ? 'Todavía no hay platos.' : 'Ningún plato coincide.'}
        </p>
      )}
      {!!meals.data?.length && (
        <ul className={styles.list} aria-label="Lista de platos">
          {meals.data.map((meal) => (
            <li key={meal.id} className={styles.item}>
              <Link className={`${styles.row} ${meal.active ? '' : styles.inactive}`} to={`/platos/${meal.id}`}>
                <span aria-hidden="true" className={`${styles.dot} ${styles[meal.category]}`} />
                <span className={styles.text}>
                  <span className={styles.name}>{meal.name}</span>
                  <span className={styles.detail}>{meal.active ? describePlacement(meal.placement) : 'Inactivo'}</span>
                </span>
                <span className={styles.category}>{categoryLabels[meal.category]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {catalog.data && (
        <p className={styles.footer}>
          {catalog.data.filter((meal) => meal.active).length} de {catalog.data.length} platos activos
        </p>
      )}
    </>
  );
}
