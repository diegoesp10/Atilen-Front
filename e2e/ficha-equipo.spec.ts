import { expect, type Locator, type Page, test } from '@playwright/test';
import { tableLayoutIssues } from './support/layout';
import { fakeJwt, mockApi } from './support/mockApi';

const TEAM_ID = '44444444-4444-4444-8444-444444444444';

// Un escudo de verdad no es cuadrado: este, más alto que ancho y con las puntas arriba, para ver que la tesela de la
// cabecera lo enseña entero.
const CREST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100"><path d="M0 0h80v60c0 22-18 34-40 40C18 94 0 82 0 60z" fill="#b91c1c"/></svg>';

// Una cuenta de club que todavía no tiene vinculado este equipo: es la que ve «Vincular a mi club».
const club = {
  type: 'Club',
  player: null,
  coach: null,
  club: { id: '22222222-2222-4222-8222-222222222222', name: 'CD Vallobín', teams: [], appointments: [], availableFilials: [], verifiedAt: null, socialLinks: null },
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
};

const teamDetail = {
  id: TEAM_ID,
  name: 'Candás CF',
  shortName: 'CAN',
  crestUrl: `/api/teams/${TEAM_ID}/crest`,
  season: {
    id: 'season-2026', label: '2026/2027', competitionId: 'comp-1', competitionName: '1ª AsturFútbol',
    level: 'Regional', region: 'Asturias', startsOn: '2026-07-01', endsOn: '2027-06-30',
  },
  standing: null,
  rosterPublished: false,
  roster: [],
  squad: null,
  profile: null,
  officialUrl: null,
  staff: null,
  sourceUrl: null,
  clubVerifiedAt: '2026-11-20T10:00:00Z',
  clubSocialLinks: null,
};

async function openTeamAsClub(page: Page) {
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: club }),
    'GET /api/auth/me': () => club,
    'GET /api/teams/:teamId': () => teamDetail,
    'GET /api/teams/:teamId/matches': () => [],
  });
  // Después de la API simulada, para que el escudo (una imagen, no JSON) lo atienda esta ruta.
  await page.route(/\/api\/teams\/[^/]+\/crest/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: CREST_SVG }));

  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await page.goto(`/equipos/${TEAM_ID}`);
}

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  expect(rect, 'elemento sin caja').not.toBeNull();
  return { ...rect!, right: rect!.x + rect!.width, bottom: rect!.y + rect!.height, centerY: rect!.y + rect!.height / 2 };
};

function header(page: Page) {
  const title = page.getByRole('heading', { level: 1, name: 'Candás CF' });
  return {
    title,
    subtitle: page.getByText('Regional · Asturias · 1ª AsturFútbol · 2026/2027', { exact: true }),
    // Decorativo (el nombre ya va al lado): sin texto alternativo, así que se busca por su imagen.
    crest: page.locator('main img[src*="/crest"]'),
    link: page.getByRole('button', { name: 'Vincular a mi club' }),
  };
}

test.describe('cabecera de la ficha del equipo', () => {
  test('el escudo a la izquierda con el nombre a su lado y «Vincular a mi club» a la derecha', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTeamAsClub(page);
    const { title, subtitle, crest, link } = header(page);
    await expect(title).toBeVisible();
    await expect(link).toBeVisible();
    await expect.poll(() => crest.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    const tile = await box(crest.locator('xpath=..'));
    const image = await box(crest);
    const name = await box(title);
    const sub = await box(subtitle);
    const button = await box(link);

    expect(tile.width, 'escudo de 80 px en escritorio').toBe(80);
    // Entero dentro de su tesela, sin recortes.
    expect(image.x).toBeGreaterThanOrEqual(tile.x);
    expect(image.right).toBeLessThanOrEqual(tile.right);
    // El nombre justo a su lado y el subtítulo debajo, alineado con él.
    expect(name.x - tile.right).toBeGreaterThan(0);
    expect(name.x - tile.right).toBeLessThanOrEqual(24);
    expect(Math.abs(sub.x - name.x)).toBeLessThanOrEqual(1);
    expect(sub.y).toBeGreaterThanOrEqual(name.bottom);
    // Escudo y texto centrados entre sí; el botón en la misma fila, al otro lado.
    expect(Math.abs(tile.centerY - (name.y + sub.bottom) / 2)).toBeLessThanOrEqual(2);
    expect(button.x).toBeGreaterThan(name.right + 200);
    expect(Math.abs(button.centerY - tile.centerY)).toBeLessThanOrEqual(2);
  });

  test('en el móvil el escudo sigue junto al nombre, el botón baja debajo y nada se sale', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openTeamAsClub(page);
    const { title, subtitle, crest, link } = header(page);
    await expect(link).toBeVisible();

    for (const width of [280, 320, 375, 414, 768, 1024, 1366, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
      await expect.poll(() => tableLayoutIssues(page), { message: `tablas a ${width} px` }).toEqual([]);

      const tile = await box(crest.locator('xpath=..'));
      const name = await box(title);
      const sub = await box(subtitle);
      const button = await box(link);
      expect(name.x, `nombre a la derecha del escudo a ${width} px`).toBeGreaterThan(tile.right);
      expect(tile.centerY, `escudo a la altura del nombre a ${width} px`).toBeGreaterThan(name.y);
      expect(tile.centerY).toBeLessThan(sub.bottom);
      expect(button.right, `botón dentro de la pantalla a ${width} px`).toBeLessThanOrEqual(width);
      if (width < 640) expect(button.y, `botón debajo del escudo a ${width} px`).toBeGreaterThanOrEqual(tile.bottom);
    }
  });
});
