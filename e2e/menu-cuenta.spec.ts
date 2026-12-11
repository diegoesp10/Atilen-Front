import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi, reply } from './support/mockApi';

// Un jugador por su cuenta: pocos apartados en la cabecera, así que en el escritorio cabe todo sin hamburguesa.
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

async function enterAsPlayer(page: Page) {
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'marcos@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: player }),
    'GET /api/auth/me': () => player,
    'GET /api/passes/mine': () => ({ passes: [], requests: [], toRedeem: [] }),
    'POST /api/auth/logout': () => reply(204),
  });
  await page.goto('/mis-pases');
  await page.getByLabel('Email').fill('marcos@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mis pases' })).toBeVisible();
}

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);

test.describe('menú de la cuenta', () => {
  test('en la cabecera: el email, Apariencia para cambiar el tema y «Cerrar sesión», que pregunta antes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enterAsPlayer(page);

    await page.getByRole('button', { name: /^Tu cuenta · Marcos Díaz/ }).click();
    const menu = page.getByRole('menu', { name: 'marcos@vallobin.es' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem')).toHaveText(['Mi perfil', 'Configuración', 'Apariencia', 'Idioma', 'Cerrar sesión']);

    await menu.getByRole('menuitem', { name: 'Apariencia' }).hover();
    const themes = page.getByRole('menu', { name: 'Apariencia' });
    await expect(themes.getByRole('menuitemradio', { name: 'Oscuro' })).toHaveAttribute('aria-checked', 'true');
    await themes.getByRole('menuitemradio', { name: 'Claro' }).click();
    expect(await theme(page)).toBe('light');
    expect(await page.evaluate(() => localStorage.getItem('tt.theme'))).toBe('light');

    await menu.getByRole('menuitem', { name: 'Idioma' }).hover();
    await expect(page.getByRole('menu', { name: 'Idioma' }).getByRole('menuitemradio')).toHaveText(['Español']);

    // Con el ratón el foco ya no está en el menú: Escape lo cierra igual.
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: /^Tu cuenta/ }).click();
    await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('en el móvil, en «Más» de la barra de abajo, con Apariencia abriéndose debajo', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await enterAsPlayer(page);

    await expect(page.getByRole('button', { name: /^Tu cuenta/ })).toBeHidden();
    await page.getByTestId('tab-bar').getByRole('button', { name: 'Más' }).click();
    const menu = page.locator('#tab-bar-more');
    await expect(menu.getByText('marcos@vallobin.es')).toBeVisible();

    await menu.getByRole('button', { name: /^Apariencia/ }).click();
    await menu.getByRole('radio', { name: 'Claro' }).click();
    expect(await theme(page)).toBe('light');
    await expect(menu.getByRole('button', { name: /^Apariencia/ })).toContainText('Claro');
    await expect(menu.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  });
});
