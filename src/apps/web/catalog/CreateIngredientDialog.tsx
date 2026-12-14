import { useEffect, useId, useRef } from 'react';
import type { Ingredient } from '../../contracts/ingredients.ts';
import { AddIngredientForm } from './AddIngredientForm.tsx';
import styles from './CatalogForm.module.css';

interface CreateIngredientDialogProps {
  name: string;
  onAdded: (ingredient: Ingredient) => void;
  onClose: () => void;
}

export function CreateIngredientDialog({ name, onAdded, onClose }: CreateIngredientDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.sectionTitle}>
        Nuevo ingrediente
      </h2>
      <AddIngredientForm initialName={name} onAdded={onAdded} onClose={() => dialog.current?.close()} />
    </dialog>
  );
}
