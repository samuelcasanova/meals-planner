import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { AddIngredientForm } from './AddIngredientForm.tsx';
import styles from './CatalogScreen.module.css';
import { fetchIngredients, ingredientsQueryKey } from './ingredientsApi.ts';

export function Ingredientes() {
  const ingredients = useQuery({ queryKey: ingredientsQueryKey, queryFn: fetchIngredients });
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <Link className={styles.link} to="/platos">
        Platos
      </Link>
      <div className={styles.heading}>
        <h1 className={styles.title}>Ingredientes</h1>
        {!isAdding && (
          <button type="button" className={styles.add} onClick={() => setIsAdding(true)}>
            Añadir ingrediente
          </button>
        )}
      </div>
      {isAdding && <AddIngredientForm onClose={() => setIsAdding(false)} />}
      {ingredients.isError && <p role="alert">No se pudieron cargar los ingredientes.</p>}
      {ingredients.data?.length === 0 && <p className={styles.empty}>Todavía no hay ingredientes.</p>}
      {!!ingredients.data?.length && (
        <ul className={styles.list} aria-label="Lista de ingredientes">
          {ingredients.data.map((ingredient) => (
            <li key={ingredient.id} className={styles.row}>
              <span className={styles.name}>{ingredient.name}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
