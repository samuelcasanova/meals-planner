import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ingredient } from '../../contracts/ingredients.ts';
import { Ingredientes } from './Ingredientes.tsx';

const ingredient = (name: string): Ingredient => ({ id: crypto.randomUUID(), name });

function renderIngredientes(fetch: (url: string, request?: RequestInit) => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(fetch));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <Ingredientes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const rowTexts = async () =>
  within(await screen.findByRole('list', { name: 'Lista de ingredientes' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

afterEach(() => vi.unstubAllGlobals());

describe('Ingredientes', () => {
  it('lists each ingredient in the order received', async () => {
    renderIngredientes(async () => Response.json([ingredient('Ajo'), ingredient('Puerro')]));

    expect(await rowTexts()).toEqual(['AjoRenombrarEliminar', 'PuerroRenombrarEliminar']);
  });

  it('says so when there are no ingredients', async () => {
    renderIngredientes(async () => Response.json([]));

    expect(await screen.findByText('Todavía no hay ingredientes.')).toBeDefined();
  });

  it('says so when the list cannot be loaded', async () => {
    renderIngredientes(async () => new Response(null, { status: 500 }));

    expect((await screen.findByRole('alert')).textContent).toBe('No se pudieron cargar los ingredientes.');
  });

  it('links back to Platos', () => {
    renderIngredientes(async () => Response.json([]));

    expect(screen.getByRole('link', { name: 'Platos' }).getAttribute('href')).toBe('/platos');
  });

  it('refreshes the list after adding one', async () => {
    const stored: Ingredient[] = [];
    renderIngredientes(async (_url, request) => {
      if (request?.method !== 'POST') return Response.json(stored);
      stored.push(ingredient('Ajo'));
      return Response.json(stored[0], { status: 201 });
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Añadir ingrediente' }));
    await user.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ajo');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await rowTexts()).toEqual(['AjoRenombrarEliminar']);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  async function renameTomato(answer: (stored: Ingredient[], name: string) => Response) {
    const stored = [ingredient('Tomate')];
    const requests: string[] = [];
    renderIngredientes(async (url, request) => {
      if (request?.method !== 'PUT') return Response.json(stored);
      requests.push(url);
      return answer(stored, JSON.parse(String(request.body)).name);
    });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Renombrar Tomate' }));
    const field = screen.getByRole('textbox', { name: 'Nombre' });
    expect((field as HTMLInputElement).value).toBe('Tomate');
    await user.clear(field);
    await user.type(field, 'Tomate triturado');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    return { id: stored[0]!.id, requests, user };
  }

  it('shows the new name after renaming', async () => {
    const { id, requests } = await renameTomato((stored, name) => {
      stored[0] = { ...stored[0]!, name };
      return Response.json(stored[0]);
    });

    expect(await screen.findByRole('button', { name: 'Renombrar Tomate triturado' })).toBeDefined();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(requests).toEqual([`/api/ingredients/${id}`]);
  });

  it('explains a duplicate name and lets the rename be cancelled', async () => {
    const { user } = await renameTomato(() =>
      Response.json({ code: 'ingredient-name-already-in-list', message: 'x' }, { status: 409 }),
    );

    expect((await screen.findByRole('alert')).textContent).toBe('Ya hay un ingrediente con ese nombre.');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(await rowTexts()).toEqual(['TomateRenombrarEliminar']);
  });

  async function deleteTomato(answer: (stored: Ingredient[]) => Response) {
    const stored = [ingredient('Ajo'), ingredient('Tomate')];
    const tomatoId = stored[1]!.id;
    const requests: { url: string; method?: string }[] = [];
    renderIngredientes(async (url, request) => {
      if (request?.method !== 'DELETE') return Response.json(stored);
      requests.push({ url, method: request.method });
      return answer(stored);
    });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Eliminar Tomate' }));
    return { id: tomatoId, requests };
  }

  it('removes a deleted ingredient from the list', async () => {
    const { id, requests } = await deleteTomato((stored) => {
      stored.pop();
      return new Response(null, { status: 204 });
    });

    await vi.waitFor(async () => expect(await rowTexts()).toEqual(['AjoRenombrarEliminar']));
    expect(requests).toEqual([{ url: `/api/ingredients/${id}`, method: 'DELETE' }]);
  });

  it.each([
    [409, 'ingredient-in-use', 'No se puede eliminar: hay platos que lo usan.'],
    [404, 'ingredient-not-found', 'Ese ingrediente ya no está en la lista.'],
    [500, undefined, 'No se pudo eliminar el ingrediente.'],
  ])('explains a %i in Spanish and keeps the row', async (status, code, message) => {
    await deleteTomato(() => (code ? Response.json({ code, message: 'x' }, { status }) : new Response(null, { status })));

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(await rowTexts()).toEqual([
      'AjoRenombrarEliminar',
      `TomateRenombrarEliminar${message}`,
    ]);
  });
});

