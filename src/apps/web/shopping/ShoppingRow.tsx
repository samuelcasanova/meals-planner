import { useMutation } from '@tanstack/react-query';
import type { NeededIngredient } from '../../contracts/shoppingList.ts';
import styles from './Compra.module.css';

interface ShoppingRowProps {
  ingredient: NeededIngredient;
  isCopied: boolean;
  onCopied: () => void;
}

export function ShoppingRow({ ingredient: { name, meals }, isCopied, onCopied }: ShoppingRowProps) {
  const copying = useMutation({
    mutationFn: async () => navigator.clipboard.writeText(name),
    networkMode: 'always',
    onSuccess: onCopied,
  });
  const action = isCopied ? 'Copiado' : 'Copiar';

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
        onClick={() => copying.mutate()}
      >
        {action}
      </button>
      {copying.isError && (
        <p role="alert" className={styles.rowError}>
          No se pudo copiar. Mantén pulsado el nombre para copiarlo.
        </p>
      )}
    </li>
  );
}
