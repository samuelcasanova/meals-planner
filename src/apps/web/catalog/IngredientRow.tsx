import { useState } from 'react';
import type { Ingredient } from '../../contracts/ingredients.ts';
import styles from './CatalogScreen.module.css';
import { IngredientForm } from './IngredientForm.tsx';
import { renameIngredient } from './ingredientsApi.ts';

export function IngredientRow({ ingredient }: { ingredient: Ingredient }) {
  const [isRenaming, setIsRenaming] = useState(false);

  return (
    <li className={styles.row}>
      {isRenaming ? (
        <div className={styles.editor}>
          <IngredientForm
            initialName={ingredient.name}
            save={(name) => renameIngredient(ingredient.id, { name })}
            onClose={() => setIsRenaming(false)}
          />
        </div>
      ) : (
        <>
          <span className={styles.name}>{ingredient.name}</span>
          <button
            type="button"
            className={styles.rowAction}
            aria-label={`Renombrar ${ingredient.name}`}
            onClick={() => setIsRenaming(true)}
          >
            Renombrar
          </button>
        </>
      )}
    </li>
  );
}
