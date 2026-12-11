import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { AddMealForm } from './AddMealForm.tsx';
import { categoryLabels } from './categories.ts';
import { fetchMeals, mealsQueryKey } from './mealsApi.ts';
import styles from './CatalogScreen.module.css';

export function Platos() {
  const meals = useQuery({ queryKey: mealsQueryKey, queryFn: fetchMeals });
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <p className={styles.subtitle}>La lista cerrada de la que sale el menú</p>
      <div className={styles.heading}>
        <h1 className={styles.title}>Platos</h1>
        <div className={styles.actions}>
          <Link className={styles.link} to="/ingredientes">
            Ingredientes
          </Link>
          {!isAdding && (
            <button type="button" className={styles.add} onClick={() => setIsAdding(true)}>
              Añadir plato
            </button>
          )}
        </div>
      </div>
      {isAdding && <AddMealForm onClose={() => setIsAdding(false)} />}
      {meals.isError && <p role="alert">No se pudieron cargar los platos.</p>}
      {meals.data?.length === 0 && <p className={styles.empty}>Todavía no hay platos.</p>}
      {!!meals.data?.length && (
        <ul className={styles.list} aria-label="Lista de platos">
          {meals.data.map((meal) => (
            <li key={meal.id} className={styles.row}>
              <span aria-hidden="true" className={`${styles.dot} ${styles[meal.category]}`} />
              <span className={styles.name}>{meal.name}</span>
              <span className={styles.category}>{categoryLabels[meal.category]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
