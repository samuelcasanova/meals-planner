import { expect, test } from '@playwright/test';

// Runs against the real deployment, so it must never write to the catalog.
test('the API is healthy', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

test('Platos shows the catalog', async ({ page }) => {
  await page.goto('/platos');

  await expect(page.getByRole('heading', { name: 'Platos' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Lista de platos' }).or(page.getByText('Todavía no hay platos.')),
  ).toBeVisible();
});

test('Menú is the start page', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Menú semanal' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Semana siguiente' })).toBeVisible();
});

test('Compra shows the shopping list', async ({ page }) => {
  await page.goto('/compra');

  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Lista de la compra' }).or(page.getByText('No hay nada que comprar.')),
  ).toBeVisible();
});
