import { devices, expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { fakeJwt, mockApi } from './support/mockApi';

// El «Registro de actividad» de la administración con la API simulada: lo que enseña, los filtros que manda al servidor y
// las páginas; en el móvil, que nada se salga de la pantalla y que todo se pulse con el dedo.
const entries = [
  {
    id: 3,
    occurredAt: '2026-12-10T18:05:00Z',
    action: 'AdminChange',
    actionLabel: 'Cambio del administrador',
    actorKind: 'Admin',
    actorKindLabel: 'Administración',
    actorName: 'Administración',
    clubId: null,
    clubName: null,
    summary: 'Añadir un tipo de lesión',
    detail: 'POST /api/admin/injury-types?origen=panel-de-lesiones-de-la-administracion-con-un-valor-muy-largo-sin-espacios',
  },
  {
    id: 2,
    occurredAt: '2026-12-10T17:40:00Z',
    action: 'PassGiven',
    actionLabel: 'Pase dado',
    actorKind: 'Coach',
    actorKindLabel: 'Técnico',
    actorName: 'Ana López',
    clubId: 'club-1',
    clubName: 'CD Vallobín',
    summary: 'CD Vallobín - Real Titánico (06-12-2026) · acta interna, gratis, para Pelayo Suárez',
    detail: 'Pase 7f3a1c2e-0b9d-4e55-8f00-1a2b3c4d5e6f, plantilla 91c2aa10-77de-4c11-9e3b-0f1e2d3c4b5a',
  },
  {
    id: 1,
    occurredAt: '2026-12-10T09:00:00Z',
    action: 'LicensePaymentFailed',
    actionLabel: 'Cobro de licencia fallido',
    actorKind: 'System',
    actorKindLabel: 'Plataforma',
    actorName: 'Pasarela de pago',
    clubId: 'club-1',
    clubName: 'CD Vallobín',
    summary: 'Cobro rechazado (intento 1, 9,90 €): fondos insuficientes; siguiente intento el 13/12 10:00',
    detail: 'Licencia 5d0c',
  },
];

const actions = [
  { value: 'AdminChange', label: 'Cambio del administrador', group: 'Administración' },
  { value: 'LicensePaymentFailed', label: 'Cobro de licencia fallido', group: 'Licencias' },
  { value: 'PassGiven', label: 'Pase dado', group: 'Pases y cobros' },
];

async function openAudit(page: Page) {
  const session = { token: fakeJwt({ role: 'Admin' }), userName: 'admin', expiresAt: new Date(Date.now() + 3_600_000).toISOString() };
  await page.addInitScript((value) => sessionStorage.setItem('tt.admin-session', value), JSON.stringify(session));
  const api = await mockApi(page, {
    'GET /api/admin/jobs': () => ({ jobs: [], sources: [], runs: [], requests: [], generatedAt: new Date().toISOString(), ingester: null }),
    'GET /api/admin/audit': (call) => ({
      entries,
      total: 120,
      page: Number(call.query.get('page')),
      pageSize: 50,
      actions,
      clubs: [{ id: 'club-1', name: 'CD Vallobín' }],
    }),
  });
  await page.goto('/jobs');
  // Las pestañas de la administración no caben: van en su menú.
  await page.getByRole('button', { name: 'Trabajos y scrapeos' }).click();
  await page.getByRole('button', { name: 'Registro de actividad', exact: true }).click();
  await expect(page.getByText('Añadir un tipo de lesión')).toBeVisible();
  return api;
}

test('el administrador ve quién hizo qué y filtra en el servidor', async ({ page }) => {
  const api = await openAudit(page);

  await expect(page.getByText('Ana López · técnico · CD Vallobín')).toBeVisible();
  await expect(page.getByText('Pasarela de pago · CD Vallobín')).toBeVisible();
  await expect(page.getByText('Página 1 de 3')).toBeVisible();

  await page.getByRole('combobox', { name: 'Qué', exact: true }).click();
  await page.getByRole('option', { name: 'Pase dado' }).click();
  await expect.poll(() => api.callsTo('GET /api/admin/audit').at(-1)?.query.get('action')).toBe('PassGiven');

  await page.getByRole('button', { name: 'Más antiguas' }).click();
  await expect(page.getByText('Página 2 de 3')).toBeVisible();
  const last = api.callsTo('GET /api/admin/audit').at(-1)!.query;
  expect([last.get('action'), last.get('page'), last.get('pageSize')]).toEqual(['PassGiven', '2', '50']);

  await expectAccessible(page);
});

test.describe('en el móvil', () => {
  // El Pixel 7 del proyecto «movil», sin cambiar de navegador (eso no se puede dentro de un grupo).
  const { defaultBrowserType: _browser, ...pixel } = devices['Pixel 7'];
  test.use(pixel);

  test('no se sale de la pantalla ni a 280 px y todo se pulsa con el dedo', async ({ page }) => {
    await openAudit(page);
    await expectFingerSized(page);
    await expectAccessible(page);

    for (const width of [412, 280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborda a ${width} px`).toBeLessThanOrEqual(0);
    }
  });
});
