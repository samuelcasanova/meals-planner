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

    expect(await rowTexts()).toEqual(['Ajo', 'Puerro']);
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

    expect(await rowTexts()).toEqual(['Ajo']);
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
