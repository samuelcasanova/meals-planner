import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Meal, MealErrorCode } from '../../contracts/meals.ts';
import { Platos } from './Platos.tsx';

const stored: Meal = { id: crypto.randomUUID(), name: 'Lentejas', category: 'blue', active: true };

function renderPlatos(answerToPost: () => Response) {
  const meals: Meal[] = [];
  const fetch = vi.fn(async (_url: string, request?: RequestInit) => {
    if (request?.method !== 'POST') return Response.json(meals);

    const response = answerToPost();
    if (response.ok) meals.push(stored);
    return response;
  });
  vi.stubGlobal('fetch', fetch);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Platos />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return fetch;
}

async function addLentils() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Añadir plato' }));
  await user.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Lentejas');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), 'Azul');
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
}

const rejection = (code: MealErrorCode, status: number) => () => Response.json({ code, message: 'x' }, { status });

afterEach(() => vi.unstubAllGlobals());

describe('AddMealForm', () => {
  it('sends the meal, closes and refreshes the list', async () => {
    const fetch = renderPlatos(() => Response.json(stored, { status: 201 }));

    await addLentils();

    expect(await screen.findByRole('listitem')).toBeDefined();
    expect(screen.queryByRole('textbox')).toBeNull();
    const [, request] = fetch.mock.calls.find(([, request]) => request?.method === 'POST')!;
    expect(JSON.parse(String(request!.body))).toEqual({ name: 'Lentejas', category: 'blue' });
  });

  it.each([
    [rejection('meal-name-already-in-catalog', 409), 'Ya hay un plato con ese nombre.'],
    [rejection('meal-name-required', 400), 'Escribe el nombre del plato.'],
    [() => new Response(null, { status: 500 }), 'No se pudo guardar el plato.'],
  ])('explains a rejection in Spanish and keeps what was typed (%#)', async (answer, message) => {
    renderPlatos(answer);

    await addLentils();

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre' }).value).toBe('Lentejas');
  });
});
