import { expect, type Locator, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

const TEAM_ID = '33333333-3333-4333-8333-333333333333';

// Un escudo de verdad no es cuadrado: este, más alto que ancho, para ver que la tesela lo enseña entero.
const CREST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100"><path d="M0 0h80v60c0 22-18 34-40 40C18 94 0 82 0 60z" fill="#1d4ed8"/></svg>';

const team = {
  teamId: TEAM_ID,
  teamName: 'CD Vallobín',
  teamShortName: 'VAL',
  teamCrestUrl: `/api/teams/${TEAM_ID}/crest`,
  competitionId: 'comp-1',
  competitionName: 'Tercera Asturfútbol',
  seasonId: 'season-2026',
  seasonLabel: '2026-27',
  seasonEndsOn: '2027-06-30',
  squadId: null,
  activeAppointments: 0,
  license: 'Active',
  licenseValidUntil: '2027-06-30',
};

const clubDto = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Club Deportivo Vallobín',
  teams: [team],
  appointments: [],
  availableFilials: [],
  verifiedAt: '2026-11-20T10:00:00Z',
  socialLinks: null,
};

const account = { type: 'Club', player: null, coach: null, club: clubDto, independent: false, verifiedAt: '2026-11-20T10:00:00Z' };

async function openMyClub(page: Page) {
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/clubs/me': () => clubDto,
  });
  // Después de la API simulada, para que el escudo (una imagen, no JSON) lo atienda esta ruta.
  await page.route(/\/api\/teams\/[^/]+\/crest/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: CREST_SVG }));

  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  expect(rect, 'elemento sin caja').not.toBeNull();
  return { ...rect!, right: rect!.x + rect!.width, bottom: rect!.y + rect!.height, centerY: rect!.y + rect!.height / 2 };
};

test.describe('cabecera de «Mi club»', () => {
  test('el escudo a la izquierda con el nombre a su lado, lleva a Configuración y nada se sale', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMyClub(page);

    const title = page.getByRole('heading', { level: 1, name: 'Club Deportivo Vallobín' });
    const crestLink = page.getByRole('link', { name: 'Cambiar el escudo en Configuración' });
    const search = page.getByRole('main').getByRole('button', { name: 'Buscar en Atilen' });
    await expect(title).toBeVisible();
    await expect(crestLink).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión del club' })).toBeVisible();
    await expect.poll(() => crestLink.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    for (const width of [280, 320, 375, 414, 768, 1024, 1366, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);

      const crest = await box(crestLink);
      const name = await box(title);
      expect(name.x, `nombre a la derecha del escudo a ${width} px`).toBeGreaterThan(crest.right);
      expect(name.x - crest.right).toBeLessThanOrEqual(24);
      expect(crest.centerY, `escudo a la altura del nombre a ${width} px`).toBeGreaterThan(name.y);
      // El buscador, al otro lado en pantallas anchas y debajo en el móvil. Entre medias baja de línea cuando el
      // subtítulo, que es largo, no le deja sitio.
      const lookup = await box(search);
      if (width >= 1366) expect(lookup.x, `buscador a la derecha a ${width} px`).toBeGreaterThan(name.right);
      if (width < 640) expect(lookup.y, `buscador debajo a ${width} px`).toBeGreaterThanOrEqual(crest.bottom);
    }

    await crestLink.click();
    await expect(page).toHaveURL(/\/configuracion$/);
  });
});
