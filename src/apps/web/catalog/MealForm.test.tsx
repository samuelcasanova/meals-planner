import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPlacement, type Meal, type MealErrorCode } from '../../contracts/meals.ts';
import { App } from '../App.tsx';

const dinnerOnFridays: Meal['placement'] = {
  mealtimes: ['dinner'],
  weekdays: ['friday'],
  season: [11, 12],
  repeatGap: 3,
  fixed: false,
};

const onion = { id: crypto.randomUUID(), name: 'Cebolla' };

const lentils: Meal = {
  id: crypto.randomUUID(),
  name: 'Lentejas',
  category: 'green',
  ingredients: [onion],
  placement: dinnerOnFridays,
  active: true,
};

const garlic = { id: crypto.randomUUID(), name: 'Ajo' };
const tomato = { id: crypto.randomUUID(), name: 'Tomate' };
const lemon = { id: crypto.randomUUID(), name: 'Limón' };
const listedIngredients = [garlic, onion, lemon, tomato];

const stored = (url: string) => {
  if (url === '/api/ingredients') return Response.json(listedIngredients);
  return url === '/api/meals' ? Response.json([lentils]) : Response.json(lentils);
};

function renderAt(path: string, answerToSave = (_url: string) => Response.json(lentils), answerToLoad = stored) {
  const saved: { url: string; method: string; body: unknown }[] = [];
  const fetch = vi.fn(async (url: string, request?: RequestInit) => {
    if (!request?.method) return answerToLoad(url);
    saved.push({ url, method: request.method, body: request.body ? JSON.parse(String(request.body)) : undefined });
    return answerToSave(url);
  });
  vi.stubGlobal('fetch', fetch);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { saved, user: userEvent.setup() };
}

const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre' });
const categoryButton = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });

const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const months = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const pressed = (names: string[]) =>
  names.filter((name) => screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true');
const gapSelect = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'No repetir hasta pasadas' });

const rejection = (code: MealErrorCode, status: number) => () => Response.json({ code, message: 'x' }, { status });

afterEach(() => vi.unstubAllGlobals());

describe('MealForm at /platos/nuevo', () => {
  it('adds a meal and goes back to Platos', async () => {
    const { saved, user } = renderAt('/platos/nuevo', () => Response.json(lentils, { status: 201 }));

    expect(screen.getByRole('heading', { name: 'Añadir plato' })).toBeDefined();
    await user.type(nameField(), 'Lentejas');
    await user.click(categoryButton('Azul'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('heading', { name: 'Platos' })).toBeDefined();
    expect(saved).toEqual([
      {
        url: '/api/meals',
        method: 'POST',
        body: { name: 'Lentejas', category: 'blue', ingredientIds: [], placement: defaultPlacement },
      },
    ]);
  });

  it('starts with Verde chosen, one Tipo at a time', async () => {
    const { user } = renderAt('/platos/nuevo');

    expect(categoryButton('Verde').getAttribute('aria-pressed')).toBe('true');
    await user.click(categoryButton('Rojo'));
    expect(categoryButton('Verde').getAttribute('aria-pressed')).toBe('false');
    expect(categoryButton('Rojo').getAttribute('aria-pressed')).toBe('true');
  });

  it.each([
    [rejection('meal-name-already-in-catalog', 409), 'Ya hay un plato con ese nombre.'],
    [rejection('meal-name-required', 400), 'Escribe el nombre del plato.'],
    [() => new Response(null, { status: 500 }), 'No se pudo guardar el plato.'],
  ])('explains a rejection in Spanish and keeps what was typed (%#)', async (answer, message) => {
    const { user } = renderAt('/platos/nuevo', answer);

    await user.type(nameField(), 'Lentejas');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(nameField().value).toBe('Lentejas');
  });

  it('links back to Platos', () => {
    renderAt('/platos/nuevo');

    const backLink = within(screen.getByRole('main')).getByRole('link', { name: 'Platos' });

    expect(backLink.getAttribute('href')).toBe('/platos');
  });

  it('goes back to Platos without saving on Cancelar', async () => {
    const { saved, user } = renderAt('/platos/nuevo');

    await user.type(nameField(), 'Lentejas');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(await screen.findByRole('heading', { name: 'Platos' })).toBeDefined();
    expect(saved).toEqual([]);
  });
});

describe('MealForm at /platos/:id', () => {
  it('shows the stored meal and saves the edit', async () => {
    const { saved, user } = renderAt(`/platos/${lentils.id}`);

    expect(screen.getByRole('heading', { name: 'Editar plato' })).toBeDefined();
    expect((await screen.findByRole<HTMLInputElement>('textbox', { name: 'Nombre' })).value).toBe('Lentejas');
    expect(categoryButton('Verde').getAttribute('aria-pressed')).toBe('true');
    await user.clear(nameField());
    await user.type(nameField(), 'Lentejas estofadas');
    await user.click(categoryButton('Azul'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('heading', { name: 'Platos' })).toBeDefined();
    expect(saved).toEqual([
      {
        url: `/api/meals/${lentils.id}`,
        method: 'PUT',
        body: { name: 'Lentejas estofadas', category: 'blue', ingredientIds: [onion.id], placement: dinnerOnFridays },
      },
    ]);
  });

  it('explains a meal that is no longer in the catalog', async () => {
    const { user } = renderAt(`/platos/${lentils.id}`, rejection('meal-not-found', 404));

    await user.click(await screen.findByRole('button', { name: 'Guardar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Ese plato ya no está en el catálogo.');
  });

  it('says so when the meal cannot be loaded', async () => {
    renderAt(`/platos/${lentils.id}`, undefined, rejection('meal-not-found', 404));

    expect((await screen.findByRole('alert')).textContent).toBe('No se pudo cargar el plato.');
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('MealForm, Dónde puede ir', () => {
  it('starts a new meal with the default placement', () => {
    renderAt('/platos/nuevo');

    expect(pressed(['Comida', 'Cena'])).toEqual(['Comida', 'Cena']);
    expect(pressed(days)).toEqual(days);
    expect(pressed(months)).toEqual(months);
    expect(screen.getByText('Todo el año.')).toBeDefined();
    expect(gapSelect().value).toBe('2');
    expect([...gapSelect().options].map((option) => option.text)).toEqual([
      '1 semana',
      '2 semanas',
      '3 semanas',
      '4 semanas',
      '5 semanas',
      '6 semanas',
      '7 semanas',
      '8 semanas',
    ]);
  });

  it('sends the placement chosen', async () => {
    const { saved, user } = renderAt('/platos/nuevo', () => Response.json(lentils, { status: 201 }));

    await user.type(nameField(), 'Cocido');
    await user.click(screen.getByRole('button', { name: 'Comida' }));
    await user.click(screen.getByRole('button', { name: 'Lunes' }));
    for (const month of months.slice(2, 11)) await user.click(screen.getByRole('button', { name: month }));
    await user.selectOptions(gapSelect(), '4 semanas');

    expect(screen.getByText('Sale 3 meses al año; el resto no se propone.')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Platos' });
    expect(saved[0]?.body).toMatchObject({
      placement: {
        mealtimes: ['dinner'],
        weekdays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        season: [1, 2, 12],
        repeatGap: 4,
        fixed: false,
      },
    });
  });

  it('shows the stored placement of a meal', async () => {
    renderAt(`/platos/${lentils.id}`);

    await screen.findByRole('textbox', { name: 'Nombre' });
    expect(pressed(['Comida', 'Cena'])).toEqual(['Cena']);
    expect(pressed(days)).toEqual(['Viernes']);
    expect(pressed(months)).toEqual(['Noviembre', 'Diciembre']);
    expect(gapSelect().value).toBe('3');
  });

  it.each([
    [rejection('mealtime-required', 400), 'Elige comida, cena o las dos.'],
    [rejection('weekday-required', 400), 'Elige al menos un día.'],
  ])('explains a placement rejection in Spanish (%#)', async (answer, message) => {
    const { user } = renderAt('/platos/nuevo', answer);

    await user.type(nameField(), 'Cocido');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });
});

describe('MealForm, Todas las semanas', () => {
  const weekly = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Todas las semanas' });
  const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name });
  const checked = (names: string[]) => names.filter((name) => radio(name).checked);

  async function openNewMeal() {
    const rendered = renderAt('/platos/nuevo', () => Response.json(lentils, { status: 201 }));
    await rendered.user.type(nameField(), 'Pizza');
    return rendered;
  }

  it('asks for one mealtime and one day, choosing none when the meal allowed several', async () => {
    const { user } = await openNewMeal();

    await user.click(weekly());

    expect(screen.getByRole('radiogroup', { name: 'Comida o cena' })).toBeDefined();
    expect(screen.getByRole('radiogroup', { name: 'Día' })).toBeDefined();
    expect(checked(['Comida', 'Cena'])).toEqual([]);
    expect(checked(days)).toEqual([]);
  });

  it('keeps a mealtime or day that was the only one', async () => {
    const { user } = await openNewMeal();
    await user.click(screen.getByRole('button', { name: 'Comida' }));

    await user.click(weekly());

    expect(checked(['Comida', 'Cena'])).toEqual(['Cena']);
    expect(checked(days)).toEqual([]);
  });

  it('hides the repeat gap', async () => {
    const { user } = await openNewMeal();

    await user.click(weekly());

    expect(screen.queryByRole('combobox', { name: 'No repetir hasta pasadas' })).toBeNull();
  });

  it('keeps the chosen day and mealtime when unticked', async () => {
    const { user } = await openNewMeal();
    await user.click(weekly());
    await user.click(radio('Cena'));
    await user.click(radio('Domingo'));

    await user.click(weekly());

    expect(pressed(['Comida', 'Cena'])).toEqual(['Cena']);
    expect(pressed(days)).toEqual(['Domingo']);
    expect(gapSelect().value).toBe('2');
  });

  it('says where the meal goes once both are chosen, and saves it as fixed', async () => {
    const { saved, user } = await openNewMeal();
    await user.click(weekly());
    await user.click(radio('Cena'));
    expect(screen.queryByText(/^Sale todas las semanas/)).toBeNull();

    await user.click(radio('Lunes'));
    await user.click(radio('Domingo'));

    expect(screen.getByText('Sale todas las semanas: domingo, cena.')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Platos' });
    expect(saved[0]?.body).toMatchObject({
      placement: { mealtimes: ['dinner'], weekdays: ['sunday'], fixed: true },
    });
  });

  it('says that a meal with a season goes every week of it', async () => {
    const { user } = await openNewMeal();
    await user.click(screen.getByRole('button', { name: 'Enero' }));
    await user.click(weekly());
    await user.click(radio('Cena'));
    await user.click(radio('Lunes'));

    expect(screen.getByText('Sale todas las semanas de su temporada: lunes, cena.')).toBeDefined();
  });

  const cold: Meal = {
    ...lentils,
    id: crypto.randomUUID(),
    name: 'Embutidos',
    placement: { mealtimes: ['dinner'], weekdays: ['friday'], season: [], repeatGap: 1, fixed: true },
  };
  const taken = 'El viernes en la cena ya sale Embutidos todas las semanas.';
  const catalogWith = (listed: () => Meal[]) => (url: string) => {
    if (url === '/api/ingredients') return Response.json(listedIngredients);
    return url === '/api/meals' ? Response.json(listed()) : Response.json(cold);
  };

  async function chooseFridayDinner(user: ReturnType<typeof userEvent.setup>) {
    await user.click(weekly());
    await user.click(radio('Cena'));
    await user.click(radio('Viernes'));
  }

  it('names the meal that already has the slot, as soon as it is chosen', async () => {
    const { user } = renderAt(
      '/platos/nuevo',
      undefined,
      catalogWith(() => [lentils, cold]),
    );

    await chooseFridayDinner(user);

    expect(await screen.findByText(taken)).toBeDefined();
    expect(screen.queryByText(/^Sale todas las semanas/)).toBeNull();
  });

  it('compares weekday and mealtime, and does not count the meal being edited', async () => {
    const pizza: Meal = {
      ...cold,
      id: crypto.randomUUID(),
      name: 'Pizza',
      placement: { ...cold.placement, weekdays: ['sunday'] },
    };
    const { user } = renderAt(
      `/platos/${cold.id}`,
      undefined,
      catalogWith(() => [cold, pizza]),
    );
    await screen.findByRole('textbox', { name: 'Nombre' });

    await user.click(radio('Domingo'));
    expect(await screen.findByText('El domingo en la cena ya sale Pizza todas las semanas.')).toBeDefined();

    await user.click(radio('Comida'));
    expect(screen.getByText('Sale todas las semanas: domingo, comida.')).toBeDefined();

    await user.click(radio('Cena'));
    await user.click(radio('Viernes'));
    expect(screen.getByText('Sale todas las semanas: viernes, cena.')).toBeDefined();
  });

  it('names the meal that took the slot after a rejected save', async () => {
    let listed: Meal[] = [];
    const { user } = renderAt(
      '/platos/nuevo',
      () => {
        listed = [cold];
        return rejection('fixed-slot-taken', 409)();
      },
      catalogWith(() => listed),
    );
    await user.type(nameField(), 'Pizza');
    await chooseFridayDinner(user);
    await screen.findByText('Sale todas las semanas: viernes, cena.');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(taken)).toBeDefined();
  });

  it.each([
    [rejection('mealtime-required', 400), 'Elige comida o cena.'],
    [rejection('weekday-required', 400), 'Elige un día.'],
  ])('asks for one when a weekly meal is missing its slot (%#)', async (answer, message) => {
    const { user } = renderAt('/platos/nuevo', answer);
    await user.type(nameField(), 'Pizza');
    await user.click(weekly());

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });
});

describe('MealForm, ingredient picker', () => {
  const picker = () => screen.getByRole('combobox', { name: 'Añadir ingrediente' });
  const offered = () =>
    within(screen.getByRole('listbox'))
      .queryAllByRole('option')
      .map((option) => option.textContent);
  const chosen = () =>
    screen
      .queryAllByRole('button', { name: /^Quitar / })
      .map((button) => button.getAttribute('aria-label')?.replace('Quitar ', ''));

  it('offers every ingredient of the list when opened with the arrow key', async () => {
    const { user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.click(picker());
    await user.keyboard('{ArrowDown}');

    expect(picker().getAttribute('aria-expanded')).toBe('true');
    expect(offered()).toEqual(['Ajo', 'Cebolla', 'Limón', 'Tomate']);
  });

  it('narrows the choices as you type, ignoring case and accents', async () => {
    const { user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.type(picker(), 'LIMON');

    expect(offered()).toEqual(['Limón']);
  });

  it('adds the ingredient chosen with the keyboard, in the order chosen, and clears the text', async () => {
    const { saved, user } = renderAt('/platos/nuevo', () => Response.json(lentils, { status: 201 }));
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.type(picker(), 'tom');
    await user.keyboard('{ArrowDown}');
    expect(picker().getAttribute('aria-activedescendant')).toBe(
      within(screen.getByRole('listbox')).getByRole('option', { name: 'Tomate' }).id,
    );
    await user.keyboard('{Enter}');
    await user.type(picker(), 'aj{ArrowDown}{Enter}');

    expect(chosen()).toEqual(['Tomate', 'Ajo']);
    expect((picker() as HTMLInputElement).value).toBe('');
    expect(screen.queryByRole('listbox')).toBeNull();

    await user.type(nameField(), 'Sofrito');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Platos' });
    expect(saved[0]?.body).toMatchObject({ ingredientIds: [tomato.id, garlic.id] });
  });

  it('adds the ingredient clicked', async () => {
    const { user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.click(picker());
    await user.keyboard('{ArrowDown}');
    await user.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Cebolla' }));

    expect(chosen()).toEqual(['Cebolla']);
  });

  it('does not offer an ingredient the meal already lists, and offers it again once removed', async () => {
    const { saved, user } = renderAt(`/platos/${lentils.id}`);
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    expect(chosen()).toEqual(['Cebolla']);
    await user.click(picker());
    await user.keyboard('{ArrowDown}');
    expect(offered()).toEqual(['Ajo', 'Limón', 'Tomate']);

    await user.click(screen.getByRole('button', { name: 'Quitar Cebolla' }));
    expect(chosen()).toEqual([]);
    await user.click(picker());
    await user.keyboard('{ArrowDown}');
    expect(offered()).toEqual(['Ajo', 'Cebolla', 'Limón', 'Tomate']);

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Platos' });
    expect(saved[0]?.body).toMatchObject({ ingredientIds: [] });
  });

  it('does not submit the form when Enter is pressed in the picker', async () => {
    const { saved, user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.type(picker(), 'xyz{Enter}');

    expect(saved).toEqual([]);
  });

  it('closes the choices with Escape', async () => {
    const { user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.type(picker(), 'a');
    expect(screen.queryByRole('listbox')).not.toBeNull();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(picker().getAttribute('aria-expanded')).toBe('false');
  });

  it('says so when the ingredient list cannot be loaded', async () => {
    renderAt('/platos/nuevo', undefined, (url) =>
      url === '/api/ingredients' ? new Response(null, { status: 500 }) : stored(url),
    );

    expect((await screen.findByRole('alert')).textContent).toBe('No se pudieron cargar los ingredientes.');
  });
});

describe('MealForm, creating an ingredient from the picker', () => {
  const pepper = { id: crypto.randomUUID(), name: 'Pimiento' };
  const picker = () => screen.getByRole('combobox', { name: 'Añadir ingrediente' });
  const dialog = () => within(screen.getByRole('dialog'));
  const options = () =>
    within(screen.getByRole('listbox'))
      .getAllByRole('option')
      .map((option) => option.textContent);
  const chosen = () =>
    screen
      .queryAllByRole('button', { name: /^Quitar / })
      .map((button) => button.getAttribute('aria-label')?.replace('Quitar ', ''));

  const answerWith = (answerToIngredient: () => Response) => (url: string) =>
    url === '/api/ingredients' ? answerToIngredient() : Response.json(lentils, { status: 201 });

  async function startCreatingPepper(answerToIngredient: () => Response) {
    const rendered = renderAt('/platos/nuevo', answerWith(answerToIngredient));
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });
    await rendered.user.type(nameField(), 'Menestra');
    await rendered.user.type(picker(), 'pimiento');
    await rendered.user.keyboard('{ArrowDown}{Enter}');
    return rendered;
  }

  it('offers Crear «X» as the last option when no ingredient has that name', async () => {
    const { user } = renderAt('/platos/nuevo');
    await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

    await user.type(picker(), 'a');

    expect(options()).toEqual(['Ajo', 'Cebolla', 'Tomate', 'Crear «a»']);
  });

  it.each(['limon', ' LIMÓN ', 'Cebolla'])(
    'does not offer Crear for "%s", which is already in the list',
    async (typed) => {
      const { user } = renderAt('/platos/nuevo');
      await screen.findByRole('combobox', { name: 'Añadir ingrediente' });

      await user.type(picker(), typed);

      expect(options().some((option) => option.startsWith('Crear'))).toBe(false);
    },
  );

  it('opens a dialog with the typed name, creates the ingredient and adds it to the meal', async () => {
    const { saved, user } = await startCreatingPepper(() => Response.json(pepper, { status: 201 }));

    expect(dialog().getByRole<HTMLInputElement>('textbox', { name: 'Nombre' }).value).toBe('pimiento');
    await user.clear(dialog().getByRole('textbox', { name: 'Nombre' }));
    await user.type(dialog().getByRole('textbox', { name: 'Nombre' }), 'Pimiento');
    await user.click(dialog().getByRole('button', { name: 'Guardar' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(chosen()).toEqual(['Pimiento']);
    expect(saved).toEqual([{ url: '/api/ingredients', method: 'POST', body: { name: 'Pimiento' } }]);
    expect(nameField().value).toBe('Menestra');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Platos' });
    expect(saved[1]?.body).toMatchObject({ name: 'Menestra', ingredientIds: [pepper.id] });
  });

  it('explains a name already in the list inside the dialog and adds nothing', async () => {
    const { saved, user } = await startCreatingPepper(() =>
      Response.json({ code: 'ingredient-name-already-in-list', message: 'x' }, { status: 409 }),
    );

    await user.click(dialog().getByRole('button', { name: 'Guardar' }));

    expect((await dialog().findByRole('alert')).textContent).toBe('Ya hay un ingrediente con ese nombre.');
    expect(chosen()).toEqual([]);
    expect(saved).toHaveLength(1);
  });

  it('closes the dialog on Cancelar without creating anything', async () => {
    const { saved, user } = await startCreatingPepper(() => Response.json(pepper, { status: 201 }));

    await user.click(dialog().getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chosen()).toEqual([]);
    expect(saved).toEqual([]);
    expect(nameField().value).toBe('Menestra');
  });
});

describe('MealForm, Activo switch', () => {
  const activeSwitch = () => screen.getByRole('switch', { name: 'Activo' });
  const inactiveLentils = { ...lentils, active: false };

  it('is not offered for a meal that is not saved yet', () => {
    renderAt('/platos/nuevo');

    expect(screen.queryByRole('switch')).toBeNull();
  });

  it.each([
    ['active', lentils, 'deactivate'],
    ['inactive', inactiveLentils, 'reactivate'],
  ])('flips a %s meal at once, without saving the rest of the form', async (_, meal, action) => {
    let current = meal;
    const { saved, user } = renderAt(
      `/platos/${meal.id}`,
      () => {
        current = { ...current, active: !current.active };
        return Response.json(current);
      },
      (url) => (url === '/api/ingredients' ? Response.json(listedIngredients) : Response.json(current)),
    );
    await screen.findByRole('textbox', { name: 'Nombre' });
    expect(activeSwitch().getAttribute('aria-checked')).toBe(String(meal.active));
    await user.type(nameField(), ' nuevo');

    await user.click(activeSwitch());

    await vi.waitFor(() => expect(activeSwitch().getAttribute('aria-checked')).toBe(String(!meal.active)));
    expect(saved).toEqual([{ url: `/api/meals/${meal.id}/${action}`, method: 'POST', body: undefined }]);
    expect(nameField().value).toBe('Lentejas nuevo');
  });

  it.each([
    [rejection('meal-not-found', 404), 'Ese plato ya no está en el catálogo.'],
    [() => new Response(null, { status: 500 }), 'No se pudo cambiar si el plato está activo.'],
  ])('explains a failure in Spanish and keeps the switch as it was (%#)', async (answer, message) => {
    const { user } = renderAt(`/platos/${lentils.id}`, answer);

    await user.click(await screen.findByRole('switch', { name: 'Activo' }));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(activeSwitch().getAttribute('aria-checked')).toBe('true');
  });
});

describe('Eliminar plato', () => {
  const noContent = () => new Response(null, { status: 204 });

  it('is not offered when adding a meal', () => {
    renderAt('/platos/nuevo');

    expect(screen.queryByRole('button', { name: 'Eliminar plato' })).toBeNull();
  });

  it('asks before deleting and keeps the meal on Cancelar', async () => {
    const { saved, user } = renderAt(`/platos/${lentils.id}`, noContent);

    await user.click(await screen.findByRole('button', { name: 'Eliminar plato' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/No se puede deshacer/)).toBeDefined();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(saved).toEqual([]);
    expect(nameField().value).toBe('Lentejas');
  });

  it('deletes the meal after confirming and goes back to Platos', async () => {
    const { saved, user } = renderAt(`/platos/${lentils.id}`, noContent);

    await user.click(await screen.findByRole('button', { name: 'Eliminar plato' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('heading', { name: 'Platos' })).toBeDefined();
    expect(saved).toEqual([{ url: `/api/meals/${lentils.id}`, method: 'DELETE', body: undefined }]);
  });

  it('does not load the deleted meal again', async () => {
    const loaded: string[] = [];
    const { user } = renderAt(`/platos/${lentils.id}`, noContent, (url) => {
      loaded.push(url);
      return stored(url);
    });
    await user.click(await screen.findByRole('button', { name: 'Eliminar plato' }));
    loaded.length = 0;

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    await screen.findByRole('heading', { name: 'Platos' });

    expect(loaded).not.toContain(`/api/meals/${lentils.id}`);
  });

  it.each([
    [
      rejection('meal-served', 409),
      'Este plato está en un menú confirmado y no se puede eliminar. Puedes desactivarlo.',
    ],
    [
      rejection('meal-in-open-week', 409),
      'Este plato está en el borrador de una semana abierta. Cámbialo allí antes de eliminarlo.',
    ],
    [rejection('meal-not-found', 404), 'Ese plato ya no está en el catálogo.'],
    [() => new Response(null, { status: 500 }), 'No se pudo eliminar el plato.'],
  ])('explains a refusal in Spanish and stays on the form (%#)', async (answer, message) => {
    const { user } = renderAt(`/platos/${lentils.id}`, answer);

    await user.click(await screen.findByRole('button', { name: 'Eliminar plato' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(nameField().value).toBe('Lentejas');
  });
});
