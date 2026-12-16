import { useQuery } from '@tanstack/react-query';
import { ClearList } from './ClearList.tsx';
import styles from './Compra.module.css';
import { fetchShoppingList, shoppingListQueryKey } from './shoppingListApi.ts';
import { ShoppingRow } from './ShoppingRow.tsx';
import { useCopiedIds } from './useCopiedIds.ts';

export function Compra() {
  const shoppingList = useQuery({ queryKey: shoppingListQueryKey, queryFn: fetchShoppingList });
  const { copiedIds, markCopied } = useCopiedIds(shoppingList.data);

  return (
    <>
      <h1 className={styles.title}>Lista de la compra</h1>
      {shoppingList.isError && <p role="alert">No se pudo cargar la lista de la compra.</p>}
      {shoppingList.data?.length === 0 && <p className={styles.empty}>No hay nada que comprar.</p>}
      {!!shoppingList.data?.length && (
        <ul className={styles.list} aria-label="Lista de la compra">
          {shoppingList.data.map((ingredient) => (
            <ShoppingRow
              key={ingredient.id}
              ingredient={ingredient}
              isCopied={copiedIds.includes(ingredient.id)}
              onCopied={() => markCopied(ingredient.id)}
            />
          ))}
        </ul>
      )}
      {!!shoppingList.data?.length && (
        <ClearList notCopied={shoppingList.data.filter(({ id }) => !copiedIds.includes(id)).length} />
      )}
    </>
  );
}
