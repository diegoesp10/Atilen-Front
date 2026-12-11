import { expect, type Page, test } from '@playwright/test';
import { expectAccessible, smallTapTargets } from './support/accessibility';
import { fakeJwt, file, mockApi } from './support/mockApi';

// Cualquier foto de perfil o escudo se ve en grande al pulsarlo (Diego, 11-12-2026), también dentro de la fila de un
// jugador, que es un enlace a su ficha: ampliar no sigue el enlace y el resto de la fila sí.

const SQUAD_ID = '44444444-4444-4444-8444-444444444444';
const TEAM_ID = '33333333-3333-4333-8333-333333333333';
const COACH_ID = '55555555-5555-4555-8555-555555555555';

// Una foto recortada, más alta que ancha, como las que sube el club; y un escudo.
const PHOTO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><circle cx="150" cy="110" r="80" fill="#64748b"/><path d="M20 400c0-90 60-170 130-170s130 80 130 170z" fill="#1d4ed8"/></svg>';
const CREST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 80 100"><path d="M0 0h80v60c0 22-18 34-40 40C18 94 0 82 0 60z" fill="#1d4ed8"/></svg>';

const players = [
  { id: 'p-aldo', fullName: 'Aldo Fabián', position: 'Defender', photoUrl: '/api/players/p-aldo/photo?v=1' },
  { id: 'p-german', fullName: 'Germán García González', position: 'Defender', photoUrl: null },
].map((p) => ({
  ...p, shirtNumber: null, fromRoster: true, linked: true, linkedPlayerName: p.fullName, status: 'Active', injury: null, inviteCode: null, leftOn: null,
}));

const summary = {
  id: SQUAD_ID, teamId: TEAM_ID, teamName: 'CD Vallobín', teamShortName: 'VAL', teamCrestUrl: `/api/teams/${TEAM_ID}/crest`, competitionId: 'comp-1',
  competitionName: '1ª AsturFútbol', competitionLevel: 'Regional', seasonId: 'season-2026', seasonLabel: '2026/2027',
  visibility: 'Public', playersCount: players.length, staffCount: 1, myRole: 'HeadCoach',
};

const coach = () => ({
  type: 'Coach',
  player: null,
  coach: { id: COACH_ID, displayName: 'Abel Pablo', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
});

async function openSquad(page: Page, extra: Parameters<typeof mockApi>[1] = {}) {
  const token = fakeJwt({ email: 'abel@datosfake.test' });
  await mockApi(page, {
    ...extra,
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach() }),
    'GET /api/auth/me': () => coach(),
    'GET /api/squads/:squadId': () => ({
      summary, canInvitePlayers: true, canManage: true, canSupervise: true, canGrantAccess: true, callUpSize: null,
      staff: [{ coachId: COACH_ID, displayName: 'Abel Pablo', role: 'HeadCoach', joinedAt: '2026-08-01T00:00:00Z', validUntil: null, photoUrl: null }],
      players, leftPlayers: [], stamp: 'huella-1',
    }),
    'GET /api/squads/:squadId/stamp': () => ({ stamp: 'huella-1' }),
    'GET /api/squads/:squadId/season-table': () => ({
      squad: summary, teamMatchesPlayed: 13, internalSheets: 8, officialSheets: 13,
      rows: players.map((player) => ({
        player, matches: 10, starts: 9, minutes: 850, goals: 1, assists: 2, yellowCards: 0, redCards: 0, fouls: 0, averageRating: null, fromInternal: 8, fromOfficial: 2,
      })),
    }),
    'GET /api/squads/:squadId/discipline': () => ({ nextMatchId: null, nextMatchKickoffAt: null, nextMatchday: null, players: [], staff: [], cycles: [] }),
    'GET /api/players/:playerId/photo': () => file('image/svg+xml', Buffer.from(PHOTO_SVG)),
    'GET /api/teams/:teamId/crest': () => file('image/svg+xml', Buffer.from(CREST_SVG)),
  });

  await page.goto('/login');
  await page.getByLabel('Email').fill('abel@datosfake.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('Abel-Pablo-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await page.goto(`/plantillas/${SQUAD_ID}`);
}

const seasonCard = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Temporada de la plantilla' }) });
const photoOf = (page: Page, name: string) => seasonCard(page).getByRole('button', { name: `Ver en grande la foto de ${name}` });
// La foto se pide cuando su fila está a punto de verse: primero se baja hasta ella.
async function loaded(page: Page, name: string) {
  await seasonCard(page).getByText(name, { exact: true }).first().scrollIntoViewIfNeeded();
  await expect.poll(() => photoOf(page, name).locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
}

test.describe('fotos y escudos en grande', () => {
  test('la foto de un jugador en su fila se abre en grande sin seguir el enlace, y el nombre sí lo sigue', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSquad(page);
    await loaded(page, 'Aldo Fabián');
    const here = page.url();

    await photoOf(page, 'Aldo Fabián').click();
    const viewer = page.getByRole('dialog', { name: 'Foto de Aldo Fabián' });
    await expect(viewer).toBeVisible();
    expect(page.url(), 'ampliar no sigue el enlace de la fila').toBe(here);
    await expect(viewer.getByRole('img', { name: 'Foto de Aldo Fabián' })).toHaveAttribute('src', /^blob:/);
    await expect(viewer.getByText('Aldo Fabián', { exact: true })).toBeVisible();
    const big = await viewer.getByRole('img').boundingBox();
    expect(big?.height, 'la foto, mucho más grande que en la fila').toBeGreaterThan(500);
    // Sin deformar: la proporción de la foto (300 × 400).
    expect(big!.width / big!.height).toBeCloseTo(0.75, 2);
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
    // El filtro de posiciones de la tabla aún no tiene nombre para el lector de pantalla: no es del visor y va aparte.
    await expectAccessible(page, { exclude: ['main [role="combobox"]'] });

    // Pulsar la foto no lo cierra; pulsar fuera, sí.
    await viewer.getByRole('img').click();
    await expect(viewer).toBeVisible();
    await page.mouse.click(30, 450);
    await expect(viewer).toBeHidden();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');

    // Con el teclado: Enter abre, el foco va a «Cerrar» y no sale de la ventana, y Escape devuelve el foco a la foto.
    await photoOf(page, 'Aldo Fabián').focus();
    await page.keyboard.press('Enter');
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Cerrar' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(viewer.getByRole('button', { name: 'Cerrar' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(photoOf(page, 'Aldo Fabián')).toBeFocused();
    expect(page.url()).toBe(here);

    // El resto de la fila sigue llevando a la ficha del jugador.
    await seasonCard(page).getByRole('link').filter({ hasText: 'Aldo Fabián' }).getByText('Aldo Fabián', { exact: true }).click();
    await expect(page).not.toHaveURL(here);
  });

  test('sin foto, las iniciales no abren nada; el escudo de la cabecera se ve en grande, el original', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSquad(page);
    await loaded(page, 'Aldo Fabián');

    await expect(photoOf(page, 'Germán García González')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Ver en grande el escudo de CD Vallobín' }).first().click();
    const viewer = page.getByRole('dialog', { name: 'Escudo de CD Vallobín' });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole('img')).toHaveAttribute('src', new RegExp(`/api/teams/${TEAM_ID}/crest$`));
    await viewer.getByRole('button', { name: 'Cerrar' }).click();
    await expect(viewer).toBeHidden();
  });

  test('la foto recortada de la cabecera de una ficha se ve en grande y no mueve la cabecera', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSquad(page, {
      'GET /api/coaches/:coachId': () => ({
        id: COACH_ID, displayName: 'Abel Pablo', photoUrl: `/api/coaches/${COACH_ID}/photo?v=1`, isMe: false, teams: [], summary: null, verifiedAt: null, qualifications: [],
      }),
      'GET /api/coaches/:coachId/photo': () => file('image/svg+xml', Buffer.from(PHOTO_SVG)),
    });
    await page.goto(`/tecnicos/${COACH_ID}`);

    // En pantalla ancha, la foto recortada a la derecha de la cabecera: el botón es la propia foto.
    const hero = page.getByRole('button', { name: 'Ver en grande la foto de Abel Pablo' });
    await expect(hero).toBeVisible();
    await expect.poll(() => hero.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const button = (await hero.boundingBox())!;
    const image = (await hero.locator('img').boundingBox())!;
    expect(Math.abs(button.width - image.width), 'el botón abraza la foto').toBeLessThan(2);
    expect(image.width / image.height).toBeCloseTo(0.75, 1);

    await hero.click();
    const viewer = page.getByRole('dialog', { name: 'Foto de Abel Pablo' });
    await expect(viewer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();

    // En el móvil, la misma foto en el avatar junto al nombre.
    await page.setViewportSize({ width: 375, height: 760 });
    const avatar = page.getByRole('button', { name: 'Ver en grande la foto de Abel Pablo' });
    await expect(avatar).toHaveCount(1);
    await avatar.click();
    await expect(viewer).toBeVisible();
  });

  test.describe('en el móvil', () => {
    test.use({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });

    test('se toca con el dedo (44 px de zona) y el visor cabe entero', async ({ page }) => {
      await openSquad(page);
      await loaded(page, 'Aldo Fabián');
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
      const small = (await smallTapTargets(page)).filter((target) => target.html.includes('data-zoom'));
      expect(small, 'fotos y escudos por debajo de 44 px para el dedo').toEqual([]);

      await photoOf(page, 'Aldo Fabián').tap();
      const viewer = page.getByRole('dialog', { name: 'Foto de Aldo Fabián' });
      await expect(viewer).toBeVisible();
      const big = await viewer.getByRole('img').boundingBox();
      expect(big!.x).toBeGreaterThanOrEqual(0);
      expect(big!.x + big!.width).toBeLessThanOrEqual(375);
      expect(big!.y + big!.height).toBeLessThanOrEqual(760);
      await viewer.getByRole('button', { name: 'Cerrar' }).tap();
      await expect(viewer).toBeHidden();
    });
  });
});
