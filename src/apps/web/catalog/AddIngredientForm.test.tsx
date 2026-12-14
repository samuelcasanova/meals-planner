import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IngredientErrorCode } from '../../contracts/ingredients.ts';
import { AddIngredientForm } from './AddIngredientForm.tsx';

async function addGarlic(answer: () => Response) {
  const fetch = vi.fn(async (_url: string, _request?: RequestInit) => answer());
  vi.stubGlobal('fetch', fetch);
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddIngredientForm onClose={onClose} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ajo');
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
  return { fetch, onClose };
}

const rejection = (code: IngredientErrorCode, status: number) => () =>
  Response.json({ code, message: 'x' }, { status });

afterEach(() => vi.unstubAllGlobals());

describe('AddIngredientForm', () => {
  it('sends the ingredient and closes', async () => {
    const { fetch, onClose } = await addGarlic(() =>
      Response.json({ id: crypto.randomUUID(), name: 'Ajo' }, { status: 201 }),
    );

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
    const [url, request] = fetch.mock.calls[0]!;
    expect(url).toBe('/api/ingredients');
    expect(JSON.parse(String(request!.body))).toEqual({ name: 'Ajo' });
  });

  it.each([
    [rejection('ingredient-name-already-in-list', 409), 'Ya hay un ingrediente con ese nombre.'],
    [rejection('ingredient-name-required', 400), 'Escribe el nombre del ingrediente.'],
    [() => new Response(null, { status: 500 }), 'No se pudo guardar el ingrediente.'],
  ])('explains a rejection in Spanish and keeps what was typed (%#)', async (answer, message) => {
    const { onClose } = await addGarlic(answer);

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre' }).value).toBe('Ajo');
    expect(onClose).not.toHaveBeenCalled();
  });
});
