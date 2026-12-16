import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Destination, OpenWeekMenus, Replacement, WeekMenu, WeekMenuSlot } from '../../contracts/weekMenus.ts';
import { MenuSemanal } from './MenuSemanal.tsx';

const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'];

function menuOf(
  week: string,
  mealFor: (date: string, mealtime: 'lunch' | 'dinner') => string | null,
  warningsFor: (date: string, mealtime: 'lunch' | 'dinner') => WeekMenuSlot['warnings'] = () => [],
): WeekMenu {
  const slots = days.flatMap((date) =>
    (['lunch', 'dinner'] as const).map((mealtime): WeekMenuSlot => {
      const name = mealFor(date, mealtime);
      return {
        date,
        mealtime,
        state: name === null ? 'unfilled' : 'meal',
        pinned: false,
        warnings: name === null ? [] : warningsFor(date, mealtime),
        meal: name === null ? null : { id: `${date}-${mealtime}`, name, category: 'green' },
      };
    }),
  );
  return { week, status: 'draft', slots };
}

const noMenus: OpenWeekMenus = {
  current: { week: '2026-12-14', menu: null },
  next: { week: '2026-12-21', menu: null },
};

function renderMenu(
  open: OpenWeekMenus,
  generated?: WeekMenu,
  rejection?: { status: number; code: string },
  suggestions: Replacement[] = [],
  replacements: Replacement[] = [],
  destinations: Destination[] = [],
) {
  const answerGet = (url: string) => {
    if (url.endsWith('/suggestions')) return suggestions;
    if (url.includes('/replacements')) return replacements;
    if (url.endsWith('/destinations')) return destinations;
    return open;
  };
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
    init?.method === 'POST'
      ? rejection
        ? Response.json({ code: rejection.code, message: '' }, { status: rejection.status })
        : Response.json(generated)
      : Response.json(answerGet(url)),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MenuSemanal />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('MenuSemanal', () => {
  it('starts on the current week, which has no menu yet', async () => {
    renderMenu(noMenus);

    expect(await screen.findByText('Todavía no hay menú')).toBeTruthy();
    expect(screen.getByText('14 – 20 de diciembre')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Semana actual' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the next week as a draft with a card per day and Comida and Cena rows', async () => {
    renderMenu({ ...noMenus, next: { week: '2026-12-21', menu: menuOf('2026-12-21', (d, t) => `${t} ${d}`) } });
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

    expect(await screen.findByText('Borrador.')).toBeTruthy();
    expect(screen.getByText('21 – 27 de diciembre')).toBeTruthy();
    const monday = screen.getByRole('heading', { name: 'Lunes 21' }).closest('li')!;
    expect(
      within(monday)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Comidalunch 2026-12-21Verde', 'Cenadinner 2026-12-21Verde']);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(7);
  });

  it('offers Generar otro menú on the next week only', async () => {
    renderMenu(noMenus);
    await screen.findByText('Todavía no hay menú');

    expect(screen.queryByRole('button', { name: /Generar/ })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }));

    expect(screen.getByRole('button', { name: 'Generar menú' })).toBeTruthy();
  });

  it('generates the first menu without asking for confirmation', async () => {
    const generated = menuOf('2026-12-21', () => 'Lentejas');
    const fetchMock = renderMenu(noMenus, generated);
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

    await userEvent.click(screen.getByRole('button', { name: 'Generar menú' }));

    expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/generate', { method: 'POST' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks for confirmation before generating another menu', async () => {
    const existing = menuOf('2026-12-21', () => 'Lentejas');
    const fetchMock = renderMenu({ ...noMenus, next: { week: '2026-12-21', menu: existing } }, existing);
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

    await userEvent.click(screen.getByRole('button', { name: 'Generar otro menú' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Se cambian todos los platos menos los fijados/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalledWith(expect.anything(), { method: 'POST' });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Generar' }));

    expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/generate', { method: 'POST' });
  });

  describe('confirming', () => {
    const confirmed = (menu: WeekMenu): WeekMenu => ({ ...menu, status: 'confirmed' });
    const nextWith = (menu: WeekMenu): OpenWeekMenus => ({ ...noMenus, next: { week: '2026-12-21', menu } });
    const currentWith = (menu: WeekMenu): OpenWeekMenus => ({ ...noMenus, current: { week: '2026-12-14', menu } });
    const holesFrom = (first: string) => (date: string, mealtime: 'lunch' | 'dinner') =>
      mealtime === 'dinner' && date >= first ? null : 'Plato';

    it('does not offer Confirmar menú before there is a menu', async () => {
      renderMenu(noMenus);
      await screen.findByText('Todavía no hay menú');
      expect(screen.queryByRole('button', { name: 'Confirmar menú' })).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }));
      expect(screen.queryByRole('button', { name: 'Confirmar menú' })).toBeNull();
    });

    it('asks before confirming and says what cannot be undone', async () => {
      const draft = menuOf('2026-12-21', () => 'Plato');
      const fetchMock = renderMenu(nextWith(draft), confirmed(draft));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar menú' }));

      const dialog = screen.getByRole('dialog');
      expect(
        within(dialog).getByText(
          'Ya no podrás generar otro menú ni volver al borrador. Los platos se pueden seguir cambiando.',
        ),
      ).toBeTruthy();
      expect(within(dialog).queryByText(/sin opciones/)).toBeNull();
      expect(fetchMock).not.toHaveBeenCalledWith(expect.anything(), { method: 'POST' });

      await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/confirm', { method: 'POST' });
    });

    it('Notice of unfilled slots before confirming', async () => {
      renderMenu(nextWith(menuOf('2026-12-21', holesFrom('2026-12-25'))));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar menú' }));

      expect(within(screen.getByRole('dialog')).getByText('Quedan 3 huecos sin opciones.')).toBeTruthy();
    });

    it('says one hole in the singular', async () => {
      renderMenu(nextWith(menuOf('2026-12-21', holesFrom('2026-12-27'))));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar menú' }));

      expect(within(screen.getByRole('dialog')).getByText('Queda 1 hueco sin opciones.')).toBeTruthy();
    });

    it('confirms the current week too', async () => {
      const draft = menuOf('2026-12-14', () => 'Plato');
      const fetchMock = renderMenu(currentWith(draft), confirmed(draft));

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar menú' }));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-14/confirm', { method: 'POST' });
    });

    it('shows Confirmado and neither Generar nor Confirmar once confirmed', async () => {
      renderMenu(nextWith(confirmed(menuOf('2026-12-21', () => 'Plato'))));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      expect(await screen.findByText('Confirmado.')).toBeTruthy();
      expect(screen.queryByText('Borrador.')).toBeNull();
      expect(screen.queryByRole('button', { name: /Generar/ })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Confirmar menú' })).toBeNull();
    });

    it('still offers to change a slot of a confirmed menu', async () => {
      renderMenu(nextWith(confirmed(menuOf('2026-12-21', () => 'Plato'))));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getAllByRole('button', { name: /Plato/ })[0]!);

      expect(screen.getByRole('button', { name: 'Fijar' })).toBeTruthy();
    });

    it('says when the menu could not be confirmed', async () => {
      renderMenu(nextWith(menuOf('2026-12-21', () => 'Plato')), undefined, {
        status: 409,
        code: 'menu-already-confirmed',
      });
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar menú' }));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }));

      expect((await screen.findByRole('alert')).textContent).toBe('No se pudo confirmar el menú.');
    });
  });

  it('shows Sin opciones for an unfilled slot and counts the missing meals', async () => {
    const menu = menuOf('2026-12-21', (date, mealtime) =>
      mealtime === 'dinner' && date >= '2026-12-25' ? null : 'Plato',
    );
    renderMenu({ ...noMenus, next: { week: '2026-12-21', menu } });
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

    expect(screen.getByText('3 huecos sin opciones. Añade platos o amplía dónde pueden ir.')).toBeTruthy();
    expect(screen.getAllByText('Sin opciones')).toHaveLength(3);
  });

  it('shows no missing-meals notice when every slot has a meal', async () => {
    renderMenu({ ...noMenus, next: { week: '2026-12-21', menu: menuOf('2026-12-21', () => 'Plato') } });
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

    await screen.findByText('Borrador.');
    expect(screen.queryByText(/huecos? sin opciones/)).toBeNull();
  });

  describe('pinning', () => {
    const withMenu = (menu: WeekMenu): OpenWeekMenus => ({ ...noMenus, next: { week: '2026-12-21', menu } });
    const pinnedMenu = (pinned: boolean) => {
      const menu = menuOf('2026-12-21', (date, mealtime) =>
        date === '2026-12-21' && mealtime === 'lunch' ? 'Lentejas' : 'Plato',
      );
      menu.slots[0]!.pinned = pinned;
      return menu;
    };

    it('shows fijado on a pinned row only', async () => {
      renderMenu(withMenu(pinnedMenu(true)));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      const monday = screen.getByRole('heading', { name: 'Lunes 21' }).closest('li')!;
      expect(within(monday).getAllByText('fijado')).toHaveLength(1);
      expect(screen.getAllByText('fijado')).toHaveLength(1);
    });

    it('opens a panel for a row and pins its slot with Fijar', async () => {
      const fetchMock = renderMenu(withMenu(pinnedMenu(false)), pinnedMenu(true));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: /Lentejas/ }));
      const panel = screen.getByRole('dialog', { name: 'Lentejas' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Fijar' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/slots/2026-12-21/lunch/pin', {
        method: 'POST',
      });
    });

    it('offers Quitar fijado for a pinned slot and unpins it', async () => {
      const fetchMock = renderMenu(withMenu(pinnedMenu(true)), pinnedMenu(false));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: /Lentejas/ }));
      const panel = screen.getByRole('dialog', { name: 'Lentejas' });
      expect(within(panel).queryByRole('button', { name: 'Fijar' })).toBeNull();
      await userEvent.click(within(panel).getByRole('button', { name: 'Quitar fijado' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/slots/2026-12-21/lunch/unpin', {
        method: 'POST',
      });
    });

    it('lets a person pin on the current week too', async () => {
      const current = { week: '2026-12-14', menu: pinnedMenu(false) };
      const fetchMock = renderMenu({ ...noMenus, current }, pinnedMenu(true));

      await userEvent.click(await screen.findByRole('button', { name: /Lentejas/ }));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fijar' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-14/slots/2026-12-21/lunch/pin', {
        method: 'POST',
      });
    });
  });

  describe('rule warnings', () => {
    const warnedMenu = () =>
      menuOf(
        '2026-12-21',
        (date, mealtime) => (date === '2026-12-24' && mealtime === 'dinner' ? 'Paella' : 'Plato'),
        (date, mealtime) => (date === '2026-12-24' && mealtime === 'dinner' ? ['mealtime', 'weekday'] : []),
      );

    it('shows a rule warning under the meal name of its row only', async () => {
      renderMenu({ ...noMenus, next: { week: '2026-12-21', menu: warnedMenu() } });
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      const thursday = screen.getByRole('heading', { name: 'Jueves 24' }).closest('li')!;
      expect(within(thursday).getByText('No suele ir en cenas')).toBeTruthy();
      expect(within(thursday).getByText('No suele ir los jueves')).toBeTruthy();
      expect(screen.getAllByText('No suele ir en cenas')).toHaveLength(1);
    });

    it('shows the rule warnings of the slot in its panel', async () => {
      renderMenu({ ...noMenus, next: { week: '2026-12-21', menu: warnedMenu() } });
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      await userEvent.click(screen.getByRole('button', { name: /Paella/ }));

      const panel = screen.getByRole('dialog', { name: 'Paella' });
      expect(within(panel).getByText('No suele ir en cenas')).toBeTruthy();
      expect(within(panel).getByText('No suele ir los jueves')).toBeTruthy();
    });
  });

  describe('Comemos fuera and Poner plato', () => {
    const slotsOf = (override: (slot: WeekMenuSlot) => void) => {
      const menu = menuOf('2026-12-21', () => 'Plato');
      override(menu.slots[0]!);
      return { ...noMenus, next: { week: '2026-12-21', menu } };
    };
    const asEmpty = (slot: WeekMenuSlot) => Object.assign(slot, { state: 'empty', meal: null });
    const asUnfilled = (slot: WeekMenuSlot) => Object.assign(slot, { state: 'unfilled', meal: null });
    const openFirstRow = async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));
      await userEvent.click(
        within(screen.getByRole('heading', { name: 'Lunes 21' }).closest('li')!).getAllByRole('button')[0]!,
      );
      return screen.getByRole('dialog');
    };

    it('says Comemos fuera on an empty row', async () => {
      renderMenu(slotsOf(asEmpty));
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));

      expect(screen.getByText('Comemos fuera')).toBeTruthy();
      expect(screen.queryByText('Sin opciones')).toBeNull();
    });

    it('offers Comemos fuera but not Poner plato for a slot with a meal', async () => {
      renderMenu(slotsOf(() => {}));

      const panel = await openFirstRow();

      expect(within(panel).getByRole('button', { name: 'Comemos fuera' })).toBeTruthy();
      expect(within(panel).queryByRole('button', { name: 'Poner plato' })).toBeNull();
    });

    it('offers only Poner plato for an empty slot', async () => {
      renderMenu(slotsOf(asEmpty));

      const panel = await openFirstRow();

      expect(within(panel).getByRole('button', { name: 'Poner plato' })).toBeTruthy();
      expect(within(panel).queryByRole('button', { name: 'Comemos fuera' })).toBeNull();
    });

    it('offers both for an unfilled slot and empties it', async () => {
      const fetchMock = renderMenu(
        slotsOf(asUnfilled),
        menuOf('2026-12-21', () => 'Plato'),
      );

      const panel = await openFirstRow();
      expect(within(panel).getByRole('button', { name: 'Poner plato' })).toBeTruthy();
      await userEvent.click(within(panel).getByRole('button', { name: 'Comemos fuera' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/slots/2026-12-21/lunch/empty', {
        method: 'POST',
      });
    });

    it('fills a slot with Poner plato', async () => {
      const fetchMock = renderMenu(
        slotsOf(asEmpty),
        menuOf('2026-12-21', () => 'Plato'),
      );

      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Poner plato' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/slots/2026-12-21/lunch/fill', {
        method: 'POST',
      });
    });

    it('takes no second tap while a change is on its way', async () => {
      const fetchMock = renderMenu(slotsOf(asEmpty));
      const panel = await openFirstRow();
      fetchMock.mockImplementation(() => new Promise<Response>(() => {}));

      await userEvent.click(within(panel).getByRole('button', { name: 'Poner plato' }));
      await userEvent.click(within(panel).getByRole('button', { name: 'Poner plato' }));

      expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
    });

    it('says when nothing fits and keeps the panel open', async () => {
      renderMenu(slotsOf(asEmpty), undefined, { status: 422, code: 'no-meal-fits' });

      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Poner plato' }));

      expect(await within(panel).findByRole('alert')).toHaveProperty(
        'textContent',
        'No hay ningún plato que quepa en este hueco.',
      );
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
  });

  describe('Cambiar por otro and Elegir plato', () => {
    const suggestion = (name: string, overrides: Partial<Replacement> = {}): Replacement => ({
      meal: { id: `id-${name}`, name, category: 'green' },
      sameCategory: true,
      weeksSinceServed: null,
      warnings: [],
      ...overrides,
    });
    const withMenu = (override: (slot: WeekMenuSlot) => void = () => {}) => {
      const menu = menuOf('2026-12-21', (date, mealtime) => `${mealtime} ${date}`);
      override(menu.slots[0]!);
      return { ...noMenus, next: { week: '2026-12-21', menu } };
    };
    const openFirstRow = async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));
      await userEvent.click(
        within(screen.getByRole('heading', { name: 'Lunes 21' }).closest('li')!).getAllByRole('button')[0]!,
      );
      return screen.getByRole('dialog');
    };
    const suggestionsUrl = '/api/week-menus/2026-12-21/slots/2026-12-21/lunch/suggestions';

    it('lists the suggestions of a slot with a meal, each with its reason', async () => {
      const fetchMock = renderMenu(withMenu(), undefined, undefined, [
        suggestion('Garbanzos', { weeksSinceServed: 5 }),
        suggestion('Pizza casera', { meal: { id: 'p', name: 'Pizza casera', category: 'red' }, sameCategory: false }),
        suggestion('Judías', { weeksSinceServed: 1 }),
      ]);
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      expect(await within(panel).findByText('Mismo color · hace 5 semanas')).toBeTruthy();
      expect(within(panel).getByText('Rojo · aún no servido')).toBeTruthy();
      expect(within(panel).getByText('Mismo color · hace 1 semana')).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledWith(suggestionsUrl);
    });

    it('shows the rule warnings of a suggestion instead of its reason', async () => {
      renderMenu(withMenu(), undefined, undefined, [
        suggestion('Paella', { warnings: ['mealtime', 'weekday'], weeksSinceServed: 5 }),
      ]);
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      expect(await within(panel).findByText('No suele ir en comidas')).toBeTruthy();
      expect(within(panel).getByText('No suele ir los lunes')).toBeTruthy();
      expect(within(panel).queryByText(/hace 5 semanas/)).toBeNull();
    });

    it('replaces the meal with Usar and closes the panel', async () => {
      const fetchMock = renderMenu(
        withMenu(),
        menuOf('2026-12-21', () => 'Plato'),
        undefined,
        [suggestion('Garbanzos')],
      );
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      await userEvent.click(await within(panel).findByRole('button', { name: 'Usar Garbanzos' }));

      expect(fetchMock).toHaveBeenCalledWith('/api/week-menus/2026-12-21/slots/2026-12-21/lunch/replace', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mealId: 'id-Garbanzos' }),
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('offers Elegir plato next to Poner plato on a slot without a meal', async () => {
      renderMenu(
        withMenu((slot) => Object.assign(slot, { state: 'empty', meal: null })),
        undefined,
        undefined,
        [suggestion('Garbanzos')],
      );
      const panel = await openFirstRow();

      expect(within(panel).getByRole('button', { name: 'Poner plato' })).toBeTruthy();
      expect(within(panel).queryByRole('button', { name: 'Cambiar por otro' })).toBeNull();
      await userEvent.click(within(panel).getByRole('button', { name: 'Elegir plato' }));

      expect(await within(panel).findByRole('button', { name: 'Usar Garbanzos' })).toBeTruthy();
    });

    it('says when there is nothing to suggest', async () => {
      renderMenu(withMenu());
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      expect(await within(panel).findByText('No hay platos que sugerir.')).toBeTruthy();
    });

    it('goes back to the actions with Volver', async () => {
      renderMenu(withMenu(), undefined, undefined, [suggestion('Garbanzos')]);
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));

      expect(within(panel).getByRole('button', { name: 'Fijar' })).toBeTruthy();
      expect(within(panel).queryByRole('button', { name: 'Usar Garbanzos' })).toBeNull();
    });

    it('puts the focus on the picker and gives it back to the opening button with Volver', async () => {
      renderMenu(withMenu(), undefined, undefined, [suggestion('Garbanzos')]);
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      expect(document.activeElement).toBe(within(panel).getByRole('heading', { name: 'Cambiar por otro' }));
      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));
      expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Cambiar por otro' }));
    });

    it.each([
      ['meal-already-in-week', 'Ese plato ya está en la semana.'],
      ['meal-inactive', 'Ese plato está desactivado.'],
      ['meal-not-found', 'No se pudo cambiar el hueco.'],
    ])('says why a meal cannot be used: %s', async (code, message) => {
      renderMenu(withMenu(), undefined, { status: 409, code }, [suggestion('Garbanzos')]);
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));

      await userEvent.click(await within(panel).findByRole('button', { name: 'Usar Garbanzos' }));

      expect((await within(panel).findByRole('alert')).textContent).toBe(message);
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('forgets the failure when going back to the actions', async () => {
      renderMenu(withMenu(), undefined, { status: 409, code: 'meal-inactive' }, [suggestion('Garbanzos')]);
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));
      await userEvent.click(await within(panel).findByRole('button', { name: 'Usar Garbanzos' }));
      await within(panel).findByRole('alert');

      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));

      expect(within(panel).queryByRole('alert')).toBeNull();
    });

    it('asks again for suggestions each time the panel is opened', async () => {
      const fetchMock = renderMenu(withMenu(), undefined, undefined, [suggestion('Garbanzos')]);
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));
      await within(panel).findByRole('button', { name: 'Usar Garbanzos' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));
      await userEvent.click(within(panel).getByRole('button', { name: 'Cerrar' }));

      const reopened = await openFirstRow();
      await userEvent.click(within(reopened).getByRole('button', { name: 'Cambiar por otro' }));
      await within(reopened).findByRole('button', { name: 'Usar Garbanzos' });

      expect(fetchMock.mock.calls.filter(([url]) => url === suggestionsUrl)).toHaveLength(2);
    });

    describe('searching', () => {
      const baseUrl = '/api/week-menus/2026-12-21/slots/2026-12-21/lunch';
      const openPicker = async (
        replacements: Replacement[],
        suggestions: Replacement[] = [suggestion('Garbanzos')],
      ) => {
        const fetchMock = renderMenu(
          withMenu(),
          menuOf('2026-12-21', () => 'Plato'),
          undefined,
          suggestions,
          replacements,
        );
        const panel = await openFirstRow();
        await userEvent.click(within(panel).getByRole('button', { name: 'Cambiar por otro' }));
        await within(panel).findByRole('button', { name: 'Usar Garbanzos' });
        return { fetchMock, panel };
      };

      it('replaces the suggestions with what it finds, each with its warnings', async () => {
        const { fetchMock, panel } = await openPicker([suggestion('Paella', { warnings: ['season'] })]);

        await userEvent.type(within(panel).getByRole('searchbox', { name: 'Buscar plato' }), 'paella');

        expect(await within(panel).findByRole('button', { name: 'Usar Paella' })).toBeTruthy();
        expect(within(panel).getByText('Fuera de temporada')).toBeTruthy();
        expect(within(panel).queryByRole('button', { name: 'Usar Garbanzos' })).toBeNull();
        expect(fetchMock).toHaveBeenCalledWith(`${baseUrl}/replacements?search=paella`);
      });

      it('replaces the meal with one found by the search', async () => {
        const { fetchMock, panel } = await openPicker([suggestion('Paella')]);
        await userEvent.type(within(panel).getByRole('searchbox', { name: 'Buscar plato' }), 'paella');

        await userEvent.click(await within(panel).findByRole('button', { name: 'Usar Paella' }));

        expect(fetchMock).toHaveBeenCalledWith(`${baseUrl}/replace`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ mealId: 'id-Paella' }),
        });
      });

      it('says when no meal matches the search', async () => {
        const { panel } = await openPicker([]);

        await userEvent.type(within(panel).getByRole('searchbox', { name: 'Buscar plato' }), 'zzz');

        expect(await within(panel).findByText('Ningún plato coincide con «zzz».')).toBeTruthy();
      });

      it('does not search while the box is empty', async () => {
        const { fetchMock, panel } = await openPicker([suggestion('Paella')]);
        const box = within(panel).getByRole('searchbox', { name: 'Buscar plato' });

        await userEvent.type(box, 'p');
        await userEvent.clear(box);

        await waitFor(() => expect(within(panel).queryByRole('button', { name: 'Usar Paella' })).toBeNull());
        expect(fetchMock.mock.calls.filter(([url]) => String(url).includes('/replacements?search=p'))).toHaveLength(0);
      });
    });
  });

  describe('Mover a…', () => {
    const baseUrl = '/api/week-menus/2026-12-21/slots/2026-12-21/lunch';
    const destination = (
      date: string,
      mealtime: 'lunch' | 'dinner',
      name: string | null,
      overrides: Partial<Destination> = {},
    ): Destination => ({
      date,
      mealtime,
      state: name === null ? 'empty' : 'meal',
      meal: name === null ? null : { id: `id-${name}`, name, category: 'green' },
      movedWarnings: [],
      swappedWarnings: [],
      ...overrides,
    });
    const menuWith = (override: (slot: WeekMenuSlot) => void = () => {}) => {
      const menu = menuOf('2026-12-21', (date, mealtime) => `${mealtime} ${date}`);
      override(menu.slots[0]!);
      return { ...noMenus, next: { week: '2026-12-21', menu } };
    };
    const openFirstRow = async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));
      await userEvent.click(
        within(screen.getByRole('heading', { name: 'Lunes 21' }).closest('li')!).getAllByRole('button')[0]!,
      );
      return screen.getByRole('dialog');
    };

    it('is offered only on a slot with a meal', async () => {
      renderMenu(menuWith((slot) => Object.assign(slot, { state: 'empty', meal: null })));

      const panel = await openFirstRow();

      expect(within(panel).queryByRole('button', { name: 'Mover a…' })).toBeNull();
    });

    it('lists the other slots with the meal each holds', async () => {
      const fetchMock = renderMenu(
        menuWith(),
        undefined,
        undefined,
        [],
        [],
        [destination('2026-12-24', 'dinner', 'Tortilla'), destination('2026-12-25', 'dinner', null)],
      );
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));

      expect(await within(panel).findByText('Jueves 24 · Cena')).toBeTruthy();
      expect(within(panel).getByText('Tortilla')).toBeTruthy();
      expect(within(panel).getByText('Viernes 25 · Cena')).toBeTruthy();
      expect(within(panel).getByText('Comemos fuera')).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledWith(`${baseUrl}/destinations`);
    });

    it('names the meal each rule warning of a move is about', async () => {
      renderMenu(
        menuWith(),
        undefined,
        undefined,
        [],
        [],
        [
          destination('2026-12-24', 'dinner', 'Tortilla', {
            movedWarnings: ['mealtime'],
            swappedWarnings: ['weekday'],
          }),
        ],
      );
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));

      expect(await within(panel).findByText('lunch 2026-12-21: No suele ir en cenas')).toBeTruthy();
      expect(within(panel).getByText('Tortilla: No suele ir los lunes')).toBeTruthy();
    });

    it('swaps the meals with Aquí and closes the panel', async () => {
      const fetchMock = renderMenu(
        menuWith(),
        menuOf('2026-12-21', () => 'Plato'),
        undefined,
        [],
        [],
        [destination('2026-12-24', 'dinner', 'Tortilla')],
      );
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));

      await userEvent.click(await within(panel).findByRole('button', { name: 'Aquí: jueves 24, cena' }));

      expect(fetchMock).toHaveBeenCalledWith(`${baseUrl}/move`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ to: { date: '2026-12-24', mealtime: 'dinner' } }),
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('puts the focus on the picker and gives it back to the opening button with Volver', async () => {
      renderMenu(menuWith(), undefined, undefined, [], [], [destination('2026-12-24', 'dinner', 'Tortilla')]);
      const panel = await openFirstRow();

      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));

      expect(document.activeElement).toBe(within(panel).getByRole('heading', { name: 'Mover a…' }));
      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));
      expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Mover a…' }));
    });

    it('says the move failed and keeps the panel open', async () => {
      renderMenu(
        menuWith(),
        undefined,
        { status: 409, code: 'slot-has-no-meal' },
        [],
        [],
        [destination('2026-12-24', 'dinner', 'Tortilla')],
      );
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));

      await userEvent.click(await within(panel).findByRole('button', { name: 'Aquí: jueves 24, cena' }));

      expect((await within(panel).findByRole('alert')).textContent).toBe('No se pudo cambiar el hueco.');
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('goes back to the actions with Volver', async () => {
      renderMenu(menuWith(), undefined, undefined, [], [], [destination('2026-12-24', 'dinner', 'Tortilla')]);
      const panel = await openFirstRow();
      await userEvent.click(within(panel).getByRole('button', { name: 'Mover a…' }));
      await within(panel).findByText('Jueves 24 · Cena');

      await userEvent.click(within(panel).getByRole('button', { name: 'Volver' }));

      expect(within(panel).getByRole('button', { name: 'Fijar' })).toBeTruthy();
    });
  });
});
