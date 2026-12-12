import { devices, expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { fakeJwt, mockApi, reply } from './support/mockApi';

// «Darme de baja» de un técnico, con la API simulada: la pide con su contraseña tras confirmarlo, la web olvida la sesión y
// «Entrar» dice hasta cuándo se puede cancelar; al volver a entrar, la API responde que está pendiente y «Cancelar la baja»
// entra con lo escrito. En el móvil, nada se sale y todo se pulsa.
const coach = {
  type: 'Coach',
  player: null,
  coach: { id: '33333333-3333-4333-8333-333333333333', displayName: 'Pepe Rivero', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: true,
  verifiedAt: '2026-11-01T10:00:00Z',
};

const EMAIL = 'pepe@vallobin.es';
const PASSWORD = 'Vallobín-2026!';
const DUE_AT = '2027-01-09T10:00:00Z';
const PENDING = 'Tu cuenta está pendiente de baja: se borrará el 9 de enero de 2027. Si quieres seguir usándola, cancela la baja.';

async function openSettings(page: Page) {
  let deletionPending = false;
  const session = () => ({ accessToken: fakeJwt({ email: EMAIL }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach });
  const api = await mockApi(page, {
    'POST /api/auth/login': () => (deletionPending ? reply(409, { status: 409, detail: PENDING, code: 'privacy.deletion_pending' }) : session()),
    'GET /api/auth/me': () => coach,
    'GET /api/alerts': () => ({ unread: 0, alerts: [], stamp: 'vacia' }),
    'GET /api/auth/password': () => ({ changedAt: null, canChange: true, nextChangeAt: null }),
    // Sin aviso de error en la tarjeta de al lado: alargaba la página y la cabecera fija tapaba a medias un botón que axe mide.
    'GET /api/auth/passkeys': () => [],
    'POST /api/auth/deletion': () => {
      deletionPending = true;
      return { dueAt: DUE_AT };
    },
    'POST /api/auth/deletion/cancel': () => {
      deletionPending = false;
      return session();
    },
  });
  await signIn(page);
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto('/configuracion');
  const card = page.getByTestId('account-deletion-card');
  await expect(card).toBeVisible();
  return { api, card };
}

async function signIn(page: Page) {
  if (!page.url().endsWith('/login')) await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test('pide la baja con la contraseña, no deja entrar mientras está pendiente y se cancela desde «Entrar»', async ({ page }) => {
  const { api, card } = await openSettings(page);

  await card.getByLabel('Tu contraseña').fill(PASSWORD);
  await card.getByRole('button', { name: 'Darme de baja' }).click();
  const dialog = page.getByRole('dialog', { name: 'Darme de baja' });
  await expect(dialog).toContainText('se borrará dentro de 30 días');
  await dialog.getByRole('button', { name: 'Darme de baja' }).click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText('Baja pedida: tu cuenta se borrará el 9 de enero de 2027.')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(EMAIL);
  expect(api.callsTo('POST /api/auth/deletion')[0].body).toEqual({ password: PASSWORD });
  expect(api.callsTo('POST /api/auth/logout')).toHaveLength(0);

  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByText(PENDING)).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Cancelar la baja' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole('list', { name: 'Notificaciones' })).toContainText('Baja cancelada');
  expect(api.callsTo('POST /api/auth/deletion/cancel')[0].body).toEqual({ email: EMAIL, password: PASSWORD, rememberMe: true });
});

test.describe('en el móvil', () => {
  // El Pixel 7 del proyecto «movil», sin cambiar de navegador (eso no se puede dentro de un grupo).
  const { defaultBrowserType: _browser, ...pixel } = devices['Pixel 7'];
  test.use(pixel);

  test('no se sale de la pantalla ni a 280 px y todo se pulsa con el dedo', async ({ page }) => {
    const { card } = await openSettings(page);
    await card.getByLabel('Tu contraseña').fill(PASSWORD);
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
