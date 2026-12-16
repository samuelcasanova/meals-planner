import { useQuery } from '@tanstack/react-query';
import styles from './Compra.module.css';
import { fetchShoppingList, shoppingListQueryKey } from './shoppingListApi.ts';

export function Compra() {
  const shoppingList = useQuery({ queryKey: shoppingListQueryKey, queryFn: fetchShoppingList });

  return (
    <>
      <h1 className={styles.title}>Lista de la compra</h1>
      {shoppingList.isError && <p role="alert">No se pudo cargar la lista de la compra.</p>}
      {shoppingList.data?.length === 0 && <p className={styles.empty}>No hay nada que comprar.</p>}
      {!!shoppingList.data?.length && (
        <ul className={styles.list} aria-label="Lista de la compra">
          {shoppingList.data.map(({ id, name, meals }) => (
            <li key={id} className={styles.row}>
              <div className={styles.text}>
                <span className={styles.name}>{name}</span>
                <span className={styles.meals}>{meals.join(', ')}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
