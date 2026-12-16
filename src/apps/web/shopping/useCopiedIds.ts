import { useEffect, useState } from 'react';
import type { NeededIngredient } from '../../contracts/shoppingList.ts';

const storageKey = 'shopping-list-copied';

const storedIds = (): string[] => JSON.parse(localStorage.getItem(storageKey) ?? '[]');

export function useCopiedIds(listed: NeededIngredient[] | undefined) {
  const [copiedIds, setCopiedIds] = useState(storedIds);

  const keep = (ids: string[]) => {
    localStorage.setItem(storageKey, JSON.stringify(ids));
    setCopiedIds(ids);
  };

  useEffect(() => {
    if (!listed) return;
    keep(storedIds().filter((id) => listed.some((ingredient) => ingredient.id === id)));
  }, [listed]);

  const markCopied = (id: string) => keep([...new Set([...storedIds(), id])]);

  return { copiedIds, markCopied };
}
