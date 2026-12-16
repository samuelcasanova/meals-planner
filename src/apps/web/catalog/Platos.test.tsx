import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPlacement, type Meal } from '../../contracts/meals.ts';
import { Platos } from './Platos.tsx';

const meal = (name: string, category: Meal['category'], mealtimes = defaultPlacement.mealtimes): Meal => ({
  id: crypto.randomUUID(),
  name,
  category,
  ingredients: [],
  placement: { ...defaultPlacement, mealtimes },
  active: true,
});

function renderPlatos(response: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => response),
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <Platos />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('Platos', () => {
  it('lists each meal with its name, mealtimes and category label, in the order received', async () => {
    renderPlatos(
      Response.json([
        meal('Albóndigas', 'red'),
        meal('Ensalada', 'green', ['lunch']),
        meal('Merluza', 'blue', ['dinner']),
      ]),
    );

    const rows = within(await screen.findByRole('list', { name: 'Lista de platos' })).getAllByRole('listitem');

    expect(rows.map((row) => row.textContent)).toEqual([
      'AlbóndigasComida o cenaRojo',
      'EnsaladaComidaVerde',
      'MerluzaCenaAzul',
    ]);
  });

  it('shows the slot of a meal that goes there every week, and Inactivo over it', async () => {
    const weekly = (name: string): Meal => ({
      ...meal(name, 'red'),
      placement: { ...defaultPlacement, mealtimes: ['dinner'], weekdays: ['sunday'], repeatGap: 1, fixed: true },
    });
    renderPlatos(Response.json([weekly('Pizza'), { ...weekly('Tortilla'), active: false }]));

    const rows = within(await screen.findByRole('list', { name: 'Lista de platos' })).getAllByRole('listitem');

    expect(rows.map((row) => row.textContent)).toEqual([
      'PizzaDomingo, cena · todas las semanasRojo',
      'TortillaInactivoRojo',
    ]);
  });

  it('links each meal to its Editar plato screen', async () => {
    const lentils = meal('Lentejas', 'green');
    renderPlatos(Response.json([lentils]));

    expect((await screen.findByRole('link', { name: /Lentejas/ })).getAttribute('href')).toBe(`/platos/${lentils.id}`);
  });

  it('links to Añadir plato', () => {
    renderPlatos(Response.json([]));

    expect(screen.getByRole('link', { name: 'Añadir plato' }).getAttribute('href')).toBe('/platos/nuevo');
  });

  it('links to the ingredient list', () => {
    renderPlatos(Response.json([]));

    expect(screen.getByRole('link', { name: 'Ingredientes' }).getAttribute('href')).toBe('/ingredientes');
  });

  it('says so when the catalog is empty', async () => {
    renderPlatos(Response.json([]));

    expect(await screen.findByText('Todavía no hay platos.')).toBeDefined();
  });

  it('says so when the catalog cannot be loaded', async () => {
    renderPlatos(new Response(null, { status: 500 }));

    expect((await screen.findByRole('alert')).textContent).toBe('No se pudieron cargar los platos.');
  });

  describe('search, colour filter and count', () => {
    const catalog = [
      meal('Cocido', 'red'),
      meal('Ensalada de pasta', 'green'),
      { ...meal('Pasta carbonara', 'red'), active: false },
    ];

    function renderCatalog() {
      const requests: string[] = [];
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) => {
          requests.push(url);
          const query = new URL(url, 'http://localhost').searchParams;
          const search = query.get('search')?.toLowerCase() ?? '';
          const found = catalog.filter(
            (found) =>
              (!query.get('category') || found.category === query.get('category')) &&
              found.name.toLowerCase().includes(search),
          );
          return Response.json(found);
        }),
      );
      render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter>
            <Platos />
          </MemoryRouter>
        </QueryClientProvider>,
      );
      return { requests, user: userEvent.setup() };
    }

    it('shows an inactive meal as Inactivo instead of its mealtimes', async () => {
      renderCatalog();

      const rows = within(await screen.findByRole('list', { name: 'Lista de platos' })).getAllByRole('listitem');

      expect(rows.map((row) => row.textContent)).toEqual([
        'CocidoComida o cenaRojo',
        'Ensalada de pastaComida o cenaVerde',
        'Pasta carbonaraInactivoRojo',
      ]);
    });

    const names = async () =>
      within(await screen.findByRole('list', { name: 'Lista de platos' }))
        .getAllByRole('listitem')
        .map((row) => row.textContent?.split(/Comida|Cena|Inactivo/)[0]);
    const chip = (label: string) => screen.getByRole('button', { name: label });

    it('counts the active meals of the whole catalog', async () => {
      renderCatalog();

      expect(await screen.findByText('2 de 3 platos activos')).toBeDefined();
    });

    it('starts on Todos with a single request', async () => {
      const { requests } = renderCatalog();

      await names();
      expect(chip('Todos').getAttribute('aria-pressed')).toBe('true');
      expect(requests).toEqual(['/api/meals']);
    });

    it('narrows to one colour, keeping the count of the whole catalog', async () => {
      const { requests, user } = renderCatalog();
      await names();

      await user.click(chip('Verde'));

      expect(await screen.findByText('Ensalada de pasta', { exact: false })).toBeDefined();
      expect(await names()).toEqual(['Ensalada de pasta']);
      expect(chip('Verde').getAttribute('aria-pressed')).toBe('true');
      expect(chip('Todos').getAttribute('aria-pressed')).toBe('false');
      expect(requests).toContain('/api/meals?category=green');
      expect(screen.getByText('2 de 3 platos activos')).toBeDefined();
    });

    it('searches once after typing stops, and combines with the colour', async () => {
      const { requests, user } = renderCatalog();
      await names();

      await user.click(chip('Rojo'));
      await user.type(screen.getByRole('searchbox', { name: 'Buscar plato o ingrediente' }), 'pasta');

      await vi.waitFor(() => expect(requests).toContain('/api/meals?search=pasta&category=red'));
      expect(await names()).toEqual(['Pasta carbonara']);
      expect(requests.filter((url) => url.includes('search='))).toEqual(['/api/meals?search=pasta&category=red']);
    });

    it('says so when nothing matches', async () => {
      const { user } = renderCatalog();
      await names();

      await user.type(screen.getByRole('searchbox', { name: 'Buscar plato o ingrediente' }), 'zzz');

      expect(await screen.findByText('Ningún plato coincide.')).toBeDefined();
      expect(screen.getByText('2 de 3 platos activos')).toBeDefined();
    });
  });
});
