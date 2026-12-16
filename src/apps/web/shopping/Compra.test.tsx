import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const serving = (list: () => NeededIngredient[]) => async () => Response.json(list());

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

  describe('Copiar', () => {
    const cebolla = needed('Cebolla', 'Lentejas');
    const chorizo = needed('Chorizo', 'Lentejas');

    it('copies the name and marks the row', async () => {
      const user = userEvent.setup();
      renderCompra(serving(() => [cebolla, chorizo]));

      await user.click(await screen.findByRole('button', { name: 'Copiar Cebolla' }));

      expect(await navigator.clipboard.readText()).toBe('Cebolla');
      expect((await screen.findByRole('button', { name: 'Copiado Cebolla' })).textContent).toBe('Copiado');
      expect(screen.getByRole('button', { name: 'Copiar Chorizo' })).toBeDefined();
    });

    it('copies within the tap itself, as iOS Safari requires', async () => {
      userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText');
      renderCompra(serving(() => [cebolla]));
      const button = await screen.findByRole('button', { name: 'Copiar Cebolla' });

      fireEvent.click(button);

      expect(writeText).toHaveBeenCalledWith('Cebolla');
      await screen.findByRole('button', { name: 'Copiado Cebolla' });
    });

    it('keeps the mark after the screen is opened again', async () => {
      const user = userEvent.setup();
      renderCompra(serving(() => [cebolla]));
      await user.click(await screen.findByRole('button', { name: 'Copiar Cebolla' }));
      await screen.findByRole('button', { name: 'Copiado Cebolla' });

      cleanup();
      renderCompra(serving(() => [cebolla]));

      expect(await screen.findByRole('button', { name: 'Copiado Cebolla' })).toBeDefined();
    });

    it('drops the mark once the ingredient leaves the list', async () => {
      const user = userEvent.setup();
      renderCompra(serving(() => [cebolla]));
      await user.click(await screen.findByRole('button', { name: 'Copiar Cebolla' }));
      await screen.findByRole('button', { name: 'Copiado Cebolla' });

      cleanup();
      renderCompra(serving(() => [chorizo]));
      await screen.findByRole('button', { name: 'Copiar Chorizo' });
      cleanup();
      renderCompra(serving(() => [cebolla]));

      expect(await screen.findByRole('button', { name: 'Copiar Cebolla' })).toBeDefined();
    });

    it('says how to copy by hand when copying fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('not allowed'));
      renderCompra(serving(() => [cebolla]));

      await user.click(await screen.findByRole('button', { name: 'Copiar Cebolla' }));

      expect((await screen.findByRole('alert')).textContent).toBe(
        'No se pudo copiar. Mantén pulsado el nombre para copiarlo.',
      );
      expect(screen.getByRole('button', { name: 'Copiar Cebolla' })).toBeDefined();
    });
  });

  describe('Vaciar lista', () => {
    const list = [needed('Cebolla', 'Lentejas'), needed('Chorizo', 'Lentejas'), needed('Huevos', 'Tortilla')];

    async function openDialog(copied: string[], clearStatus = 204) {
      const user = userEvent.setup();
      let stored = list;
      const requests: string[] = [];
      renderCompra(async (url, request) => {
        if (request?.method !== 'POST') return Response.json(stored);
        requests.push(url);
        if (clearStatus === 204) stored = [];
        return new Response(null, { status: clearStatus });
      });
      for (const name of copied) await user.click(await screen.findByRole('button', { name: `Copiar ${name}` }));
      await user.click(await screen.findByRole('button', { name: 'Vaciar lista' }));
      const dialog = within(screen.getByRole('dialog', { name: '¿Vaciar la lista?' }));
      return { user, dialog, requests };
    }

    it('warns that it cannot be undone and counts the ingredients not copied', async () => {
      const { dialog } = await openDialog(['Cebolla']);

      expect(dialog.getByText('Quedan 2 ingredientes sin copiar.')).toBeDefined();
      expect(dialog.getByText('Los ingredientes desaparecen de la lista y no se puede deshacer.')).toBeDefined();
    });

    it('counts a single ingredient not copied', async () => {
      const { dialog } = await openDialog(['Cebolla', 'Chorizo']);

      expect(dialog.getByText('Queda 1 ingrediente sin copiar.')).toBeDefined();
    });

    it('gives no count when all are copied', async () => {
      const { dialog } = await openDialog(['Cebolla', 'Chorizo', 'Huevos']);

      expect(dialog.queryByText(/sin copiar/)).toBeNull();
    });

    it('empties the list and drops the marks', async () => {
      const { user, dialog, requests } = await openDialog(['Cebolla']);

      await user.click(dialog.getByRole('button', { name: 'Vaciar' }));

      expect(await screen.findByText('No hay nada que comprar.')).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Vaciar lista' })).toBeNull();
      expect(requests).toEqual(['/api/shopping-list/clear']);
      await vi.waitFor(() => expect(Object.values(localStorage)).toEqual(['[]']));
    });

    it('keeps the list when the dialog is cancelled', async () => {
      const { user, dialog, requests } = await openDialog([]);

      await user.click(dialog.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(requests).toEqual([]);
    });

    it('says so when the list cannot be cleared', async () => {
      const { user, dialog } = await openDialog([], 500);

      await user.click(dialog.getByRole('button', { name: 'Vaciar' }));

      expect((await screen.findByRole('alert')).textContent).toBe('No se pudo vaciar la lista.');
      expect(screen.getByRole('list', { name: 'Lista de la compra' })).toBeDefined();
    });
  });
});
