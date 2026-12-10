import { readFile } from 'node:fs/promises';
import { devices, expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { fakeJwt, file, mockApi, reply } from './support/mockApi';

// «Tus datos» en la Configuración de un club, con la API simulada: descarga el ZIP con su nombre, lo confirma con un aviso
// flotante y, si se pide otra vez enseguida, el límite también va en un aviso. En el móvil, nada se sale y todo se pulsa.
const club = {
  type: 'Club',
  player: null,
  coach: null,
  club: { id: '22222222-2222-4222-8222-222222222222', name: 'CD Vallobín', teams: [], appointments: [], availableFilials: [] },
  independent: false,
  verifiedAt: '2026-11-01T10:00:00Z',
};

const TOO_SOON = 'Acabas de descargar tus datos. Puedes volver a hacerlo dentro de 5 minutos.';
// Un ZIP vacío de verdad (solo el final del directorio central): lo que guarda el navegador es lo que manda la API.
const EMPTY_ZIP = Buffer.from([0x50, 0x4b, 0x05, 0x06, ...new Array<number>(18).fill(0)]);

async function openSettings(page: Page) {
  let downloads = 0;
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: club }),
    'GET /api/auth/me': () => club,
    'GET /api/alerts': () => ({ unread: 0, alerts: [], stamp: 'vacia' }),
    'GET /api/auth/password': () => ({ changedAt: null, canChange: true, nextChangeAt: null }),
    'GET /api/auth/data': () =>
      ++downloads === 1 ? file('application/zip', EMPTY_ZIP) : reply(409, { status: 409, detail: TOO_SOON, code: 'privacy.export_too_soon' }),
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto('/configuracion');
  const card = page.getByTestId('my-data-card');
  await expect(card).toBeVisible();
  return { api, card };
}

test('descarga los datos de la cuenta en un ZIP con su nombre y el límite lo dice un aviso flotante', async ({ page }) => {
  const { api, card } = await openSettings(page);

  const [download] = await Promise.all([page.waitForEvent('download'), card.getByRole('button', { name: 'Descargar mis datos' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^atilen-mis-datos-\d{4}-\d{2}-\d{2}\.zip$/);
  expect(await readFile(await download.path())).toEqual(EMPTY_ZIP);
  const toasts = page.getByRole('list', { name: 'Notificaciones' });
  await expect(toasts).toContainText(`Descargado: ${download.suggestedFilename()}`);
  expect(api.callsTo('GET /api/auth/data')[0].headers.authorization).toMatch(/^Bearer /);

  await card.getByRole('button', { name: 'Descargar mis datos' }).click();
  await expect(toasts).toContainText(TOO_SOON);
  await expect(toasts).not.toContainText('Descargado:');

  await expectAccessible(page);
});

test.describe('en el móvil', () => {
  // El Pixel 7 del proyecto «movil», sin cambiar de navegador (eso no se puede dentro de un grupo).
  const { defaultBrowserType: _browser, ...pixel } = devices['Pixel 7'];
  test.use(pixel);

  test('no se sale de la pantalla ni a 280 px y todo se pulsa con el dedo', async ({ page }) => {
    const { card } = await openSettings(page);
    await card.scrollIntoViewIfNeeded();
    await expectFingerSized(page);
    await expectAccessible(page);

    for (const width of [412, 280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborda a ${width} px`).toBeLessThanOrEqual(0);
    }
  });
});
