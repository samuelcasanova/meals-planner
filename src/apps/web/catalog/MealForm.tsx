import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  defaultPlacement,
  mealSchema,
  type EditMealRequest,
  type Meal,
  type MealErrorCode,
} from '../../contracts/meals.ts';
import styles from './CatalogForm.module.css';
import screenStyles from './CatalogScreen.module.css';
import { categoryDescriptions, categoryLabels } from '../shared/categories.ts';
import { MealRejectedError } from './MealRejectedError.ts';
import { addMeal, editMeal, fetchMeal, mealsQueryKey } from './mealsApi.ts';
import { ActiveSwitch } from './ActiveSwitch.tsx';
import { CreateIngredientDialog } from './CreateIngredientDialog.tsx';
import { DeleteMealSection } from './DeleteMealSection.tsx';
import { IngredientPicker } from './IngredientPicker.tsx';
import { draftOf, PlacementFields, placementOf } from './PlacementFields.tsx';

type MealDraft = Pick<Meal, 'name' | 'category' | 'ingredients' | 'placement'>;

const newMeal: MealDraft = { name: '', category: 'green', ingredients: [], placement: defaultPlacement };

const rejectionMessages: Partial<Record<MealErrorCode, string>> = {
  'meal-name-required': 'Escribe el nombre del plato.',
  'mealtime-required': 'Elige comida, cena o las dos.',
  'weekday-required': 'Elige al menos un día.',
  'meal-name-already-in-catalog': 'Ya hay un plato con ese nombre.',
  'meal-not-found': 'Ese plato ya no está en el catálogo.',
};

const messageFor = (error: Error) =>
  (error instanceof MealRejectedError && error.code && rejectionMessages[error.code]) || 'No se pudo guardar el plato.';

export function MealForm() {
  const { id } = useParams();
  const stored = useQuery({
    queryKey: [...mealsQueryKey, id],
    queryFn: () => fetchMeal(id!),
    enabled: id !== undefined,
  });

  return (
    <>
      <Link className={screenStyles.link} to="/platos">
        Platos
      </Link>
      <div className={screenStyles.heading}>
        <h1 className={screenStyles.title}>{id === undefined ? 'Añadir plato' : 'Editar plato'}</h1>
        {stored.data && <ActiveSwitch meal={stored.data} />}
      </div>
      {stored.isError && <p role="alert">No se pudo cargar el plato.</p>}
      {id === undefined && <MealFields initial={newMeal} save={addMeal} />}
      {id !== undefined && stored.data && (
        <>
          <MealFields key={id} initial={stored.data} save={(meal) => editMeal(id, meal)} />
          <DeleteMealSection id={id} />
        </>
      )}
    </>
  );
}

function MealFields({ initial, save }: { initial: MealDraft; save: (meal: EditMealRequest) => Promise<void> }) {
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState(initial.category);
  const [ingredients, setIngredients] = useState(initial.ingredients);
  const [ingredientToCreate, setIngredientToCreate] = useState<string>();
  const [placement, setPlacement] = useState(draftOf(initial.placement));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const saving = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: mealsQueryKey });
      await navigate('/platos');
    },
  });
  const ids = { plato: useId(), category: useId(), ingredients: useId(), placement: useId() };

  return (
    <>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          saving.mutate({
            name,
            category,
            ingredientIds: ingredients.map((ingredient) => ingredient.id),
            placement: placementOf(placement),
          });
        }}
      >
        <section aria-labelledby={ids.plato} className={styles.section}>
          <h2 id={ids.plato} className={styles.sectionTitle}>
            Plato
          </h2>
          <label className={styles.field}>
            Nombre
            <input
              className={styles.control}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              autoComplete="off"
            />
          </label>
          <div className={styles.field}>
            <span id={ids.category}>Tipo</span>
            <div role="group" aria-labelledby={ids.category} className={styles.choices}>
              {mealSchema.shape.category.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={styles.choice}
                  aria-pressed={category === option}
                  onClick={() => setCategory(option)}
                >
                  <span aria-hidden="true" className={`${screenStyles.dot} ${screenStyles[option]}`} />
                  <span>
                    <strong>{categoryLabels[option]}</strong> · {categoryDescriptions[option]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section aria-labelledby={ids.ingredients} className={styles.section}>
          <h2 id={ids.ingredients} className={styles.sectionTitle}>
            Ingredientes
          </h2>
          <p className={styles.hint}>Solo para no olvidarlos en la compra. Sin cantidades.</p>
          <IngredientPicker chosen={ingredients} onChange={setIngredients} onCreate={setIngredientToCreate} />
        </section>
        <section aria-labelledby={ids.placement} className={styles.section}>
          <h2 id={ids.placement} className={styles.sectionTitle}>
            Dónde puede ir
          </h2>
          <PlacementFields placement={placement} onChange={setPlacement} />
        </section>
        {saving.isError && (
          <p role="alert" className={styles.error}>
            {messageFor(saving.error)}
          </p>
        )}
        <div className={styles.actions}>
          <button type="submit" className={styles.save} disabled={saving.isPending}>
            Guardar
          </button>
          <button type="button" className={styles.cancel} onClick={() => navigate('/platos')}>
            Cancelar
          </button>
        </div>
      </form>
      {ingredientToCreate !== undefined && (
        <CreateIngredientDialog
          name={ingredientToCreate}
          onAdded={(created) => setIngredients((current) => [...current, created])}
          onClose={() => setIngredientToCreate(undefined)}
        />
      )}
    </>
  );
}
