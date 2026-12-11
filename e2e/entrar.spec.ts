import { expect, test } from '@playwright/test';
import { fakeJwt, mockApi, reply } from './support/mockApi';

const player = {
  type: 'Player',
  player: {
    id: '11111111-1111-4111-8111-111111111111',
    displayName: 'Marcos Díaz',
    position: 'Forward',
    birthDate: null,
    squad: null,
    photoUrl: null,
    publicProfile: false,
  },
  coach: null,
  club: null,
  independent: true,
  verifiedAt: '2026-11-01T10:00:00Z',
};

test.describe('entrar', () => {
  test('con su email y contraseña entra y vuelve a la página que quería ver', async ({ page }) => {
    const api = await mockApi(page, {
      'POST /api/auth/login': () => ({ accessToken: fakeJwt(), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: player }),
      'GET /api/auth/me': () => player,
      'GET /api/passes/mine': () => ({ passes: [], requests: [], toRedeem: [] }),
    });

    await page.goto('/mis-pases');
    await page.getByLabel('Email').fill('marcos@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page).toHaveURL(/\/mis-pases$/);
    expect(api.callsTo('POST /api/auth/login')[0]?.body).toEqual({ email: 'marcos@vallobin.es', password: 'Vallobín-2026!', rememberMe: true });
    await expect(page.getByRole('heading', { name: 'Mis pases' })).toBeVisible();
    // Con sesión, la cabecera lleva el menú de la cuenta (con «Cerrar sesión» dentro); en el móvil y la tablet, «Más» de
    // la barra de abajo.
    const account = page.getByRole('button', { name: /^Tu cuenta/ });
    const more = page.getByTestId('tab-bar').getByRole('button', { name: 'Más' });
    await expect(account.or(more)).toBeVisible();
    if (await more.isVisible()) await more.click();
    else await account.click();
    await expect(page.getByText('Cerrar sesión', { exact: true })).toBeVisible();
    // La sesión queda guardada para la próxima visita.
    expect(await page.evaluate(() => localStorage.getItem('tt.token'))).toBeTruthy();
  });

  test('con la contraseña mal, lo dice y no entra', async ({ page }) => {
    await mockApi(page, {
      'POST /api/auth/login': () => reply(401, { status: 401, title: 'No autenticado', detail: 'El email o la contraseña no son correctos.', code: 'auth.invalid_credentials' }),
    });

    await page.goto('/login');
    await page.getByLabel('Email').fill('marcos@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('mal');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page.getByText('El email o la contraseña no son correctos.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('tt.token'))).toBeNull();
  });
});
