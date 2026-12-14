import type { Ingredient } from '../../contracts/ingredients.ts';
import { IngredientForm } from './IngredientForm.tsx';
import { addIngredient } from './ingredientsApi.ts';

interface AddIngredientFormProps {
  initialName?: string;
  onAdded?: (ingredient: Ingredient) => void;
  onClose: () => void;
}

export function AddIngredientForm({ initialName, onAdded, onClose }: AddIngredientFormProps) {
  return (
    <IngredientForm
      initialName={initialName}
      save={(name) => addIngredient({ name })}
      onSaved={onAdded}
      onClose={onClose}
    />
  );
}
