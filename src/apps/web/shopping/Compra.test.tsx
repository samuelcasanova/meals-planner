import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NeededIngredient } from '../../contracts/shoppingList.ts';
import { Compra } from './Compra.tsx';

const needed = (name: string, ...meals: string[]): NeededIngredient => ({ id: crypto.randomUUID(), name, meals });

function renderCompra(fetch: (url: string, request?: RequestInit) => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(fetch));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Compra />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('Compra', () => {
  it('lists each ingredient in the order received, with the meals that need it', async () => {
    renderCompra(async () => Response.json([needed('Cebolla', 'Lentejas', 'Tortilla'), needed('Chorizo', 'Lentejas')]));

    const rows = within(await screen.findByRole('list', { name: 'Lista de la compra' })).getAllByRole('listitem');

    expect(within(rows[0]!).getByText('Cebolla')).toBeDefined();
    expect(within(rows[0]!).getByText('Lentejas, Tortilla')).toBeDefined();
    expect(within(rows[1]!).getByText('Chorizo')).toBeDefined();
    expect(within(rows[1]!).getByText('Lentejas')).toBeDefined();
  });

  it('says so when there is nothing to buy', async () => {
    renderCompra(async () => Response.json([]));

    expect(await screen.findByText('No hay nada que comprar.')).toBeDefined();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('says so when the list cannot be loaded', async () => {
    renderCompra(async () => new Response(null, { status: 500 }));

    expect((await screen.findByRole('alert')).textContent).toBe('No se pudo cargar la lista de la compra.');
    expect(screen.queryByText('No hay nada que comprar.')).toBeNull();
  });
});
