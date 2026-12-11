import { IngredientForm } from './IngredientForm.tsx';
import { addIngredient } from './ingredientsApi.ts';

export function AddIngredientForm({ onClose }: { onClose: () => void }) {
  return <IngredientForm save={(name) => addIngredient({ name })} onClose={onClose} />;
}
