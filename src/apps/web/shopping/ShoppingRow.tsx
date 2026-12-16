import { useState } from 'react';
import type { NeededIngredient } from '../../contracts/shoppingList.ts';
import styles from './Compra.module.css';

interface ShoppingRowProps {
  ingredient: NeededIngredient;
  isCopied: boolean;
  onCopied: () => void;
}

export function ShoppingRow({ ingredient: { name, meals }, isCopied, onCopied }: ShoppingRowProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const action = isCopied ? 'Copiado' : 'Copiar';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(name);
      setHasFailed(false);
      onCopied();
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <li className={styles.row}>
      <div className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meals}>{meals.join(', ')}</span>
      </div>
      <button
        type="button"
        className={isCopied ? styles.copied : styles.copy}
        aria-label={`${action} ${name}`}
        onClick={copy}
      >
        {action}
      </button>
      {hasFailed && (
        <p role="alert" className={styles.rowError}>
          No se pudo copiar. Mantén pulsado el nombre para copiarlo.
        </p>
      )}
    </li>
  );
}
