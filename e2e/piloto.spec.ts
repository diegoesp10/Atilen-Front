import { expect, test } from '@playwright/test';
import { mockApi, reply } from './support/mockApi';

// «Pedir el piloto» sin cuenta: lo que se manda, la respuesta igual siempre y el límite de solicitudes seguidas.
test.describe('pedir el piloto', () => {
  test('desde la portada en beta cerrada, se rellena y se manda: llega lo escrito y la trampa vacía', async ({ page }) => {
    const api = await mockApi(page, {
      'GET /api/auth/registration-options': () => ({ clubInviteRequired: true }),
      'POST /api/pilot-requests': () => reply(202),
    });

    await page.goto('/');
    await page.getByRole('link', { name: 'pide el piloto' }).click();
    await expect(page).toHaveURL(/\/piloto$/);

    await page.getByLabel('Club', { exact: true }).fill('CD Vallobín');
    await page.getByLabel('Tu nombre').fill('Marta Suárez');
    await page.getByLabel('Cargo en el club').fill('Coordinación');
    await page.getByLabel('Correo').fill('marta@vallobin.es');
    await page.getByLabel('Teléfono').fill('600 111 222');
    await page.getByLabel('Equipos que lo usarían').fill('Infantil A, Cadete B');
    await page.getByRole('button', { name: 'Pedir el piloto' }).click();

    await expect(page.getByText('Te escribiremos a marta@vallobin.es en unos días.')).toBeVisible();
    const sent = api.calls.find((call) => call.method === 'POST' && call.path === '/api/pilot-requests');
    expect(sent?.body).toEqual({
      clubName: 'CD Vallobín', contactName: 'Marta Suárez', role: 'Coordinación', email: 'marta@vallobin.es',
      phone: '600 111 222', teams: 'Infantil A, Cadete B', message: null, website: '',
    });
  });

  test('con la beta abierta la portada no lo enlaza', async ({ page }) => {
    await mockApi(page, { 'GET /api/auth/registration-options': () => ({ clubInviteRequired: false }) });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Darme de alta' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'pide el piloto' })).toHaveCount(0);
  });

  test('tras varias seguidas, el aviso dice cuánto esperar', async ({ page }) => {
    const detail = 'Has mandado varias solicitudes seguidas. Vuelve a intentarlo dentro de 40 minutos.';
    await mockApi(page, { 'POST /api/pilot-requests': () => reply(429, { status: 429, detail, code: 'pilot_request.too_many' }) });

    await page.goto('/piloto');
    await page.getByLabel('Club', { exact: true }).fill('CD Vallobín');
    await page.getByLabel('Tu nombre').fill('Marta Suárez');
    await page.getByLabel('Correo').fill('marta@vallobin.es');
    await page.getByRole('button', { name: 'Pedir el piloto' }).click();

    await expect(page.getByText(detail)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pedir el piloto' })).toBeEnabled();
  });
});
