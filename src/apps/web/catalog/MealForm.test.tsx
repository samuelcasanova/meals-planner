import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Meal, MealErrorCode } from '../../contracts/meals.ts';
import { App } from '../App.tsx';

const lentils: Meal = { id: crypto.randomUUID(), name: 'Lentejas', category: 'green', active: true };

const stored = (url: string) => (url === '/api/meals' ? Response.json([lentils]) : Response.json(lentils));

function renderAt(path: string, answerToSave = () => Response.json(lentils), answerToLoad = stored) {
  const saved: { url: string; method: string; body: unknown }[] = [];
  const fetch = vi.fn(async (url: string, request?: RequestInit) => {
    if (!request?.method) return answerToLoad(url);
    saved.push({ url, method: request.method, body: JSON.parse(String(request.body)) });
    return answerToSave();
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
    expect(saved).toEqual([{ url: '/api/meals', method: 'POST', body: { name: 'Lentejas', category: 'blue' } }]);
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
      { url: `/api/meals/${lentils.id}`, method: 'PUT', body: { name: 'Lentejas estofadas', category: 'blue' } },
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
