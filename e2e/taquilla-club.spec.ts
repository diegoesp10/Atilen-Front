import { expect, type Page, test } from '@playwright/test';
import { tableLayoutIssues } from './support/layout';
import { fakeJwt, mockApi } from './support/mockApi';

// La taquilla del club por equipos: se elige el equipo (los que cubre su licencia) y, de él, los partidos; y se exporta
// eligiendo los partidos en una tabla.
const FIRST = '33333333-3333-4333-8333-333333333333';
const FILIAL = '44444444-4444-4444-8444-444444444444';

const ref = (id: string, name: string, shortName: string) => ({ id, name, shortName, crestUrl: null });
const vallobin = ref(FIRST, 'CD Vallobín', 'VAL');
const vallobinB = ref(FILIAL, 'CD Vallobín B', 'VAL B');

function row(matchId: string, home: ReturnType<typeof ref>, rival: string, kickoffAt: string, revenueCents: number) {
  const sold = revenueCents / 500;
  return {
    matchId,
    teamId: home.id,
    teamName: home.name,
    match: {
      id: matchId,
      seasonId: 'season-2026',
      matchday: 5,
      kickoffAt,
      status: 'Played',
      homeTeam: home,
      awayTeam: ref(`${matchId}-rival`, rival, rival.slice(0, 3).toUpperCase()),
      homeGoals: 2,
      awayGoals: 1,
      venue: 'La Florida',
    },
    started: true,
    isToday: false,
    canOpen: false,
    canRecord: true,
    recorded: true,
    prepared: false,
    isOpen: false,
    openedAt: null,
    closedAt: null,
    spectators: sold + 40,
    freeEntries: 40,
    ticketsSold: sold,
    revenueCents,
    tickets: [{ id: `${matchId}-general`, name: 'General', priceCents: 500, sold, amountCents: revenueCents }],
    notes: null,
    updatedAt: kickoffAt,
    hasDoorLink: false,
    stamp: 'stamp-1',
    own: null,
  };
}

const attendance = {
  seasonLabel: '2026-27',
  currency: 'EUR',
  teams: [
    { teamId: FIRST, teamName: 'CD Vallobín', shortName: 'VAL', crestUrl: null, competitionName: 'Regional Preferente' },
    { teamId: FILIAL, teamName: 'CD Vallobín B', shortName: 'VAL B', crestUrl: null, competitionName: 'Segunda Regional' },
  ],
  matches: [
    row('m-lealtad', vallobin, 'CD Lealtad', '2026-11-22T15:00:00Z', 150_000),
    row('m-llanera', vallobinB, 'UD Llanera B', '2026-11-15T10:00:00Z', 20_000),
    row('m-titanico', vallobin, 'Real Titánico', '2026-10-25T15:00:00Z', 100_000),
  ],
  lastTickets: [{ name: 'General', priceCents: 500 }],
};

const clubTeam = (teamId: string, teamName: string, teamShortName: string, competitionName: string) => ({
  teamId,
  teamName,
  teamShortName,
  teamCrestUrl: null,
  competitionId: `comp-${teamId}`,
  competitionName,
  seasonId: 'season-2026',
  seasonLabel: '2026-27',
  seasonEndsOn: '2027-06-30',
  squadId: null,
  activeAppointments: 1,
  activePlayers: 16,
  license: 'Active',
  licenseValidUntil: '2027-06-30',
});
const club = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Club Deportivo Vallobín',
  teams: [clubTeam(FIRST, 'CD Vallobín', 'VAL', 'Regional Preferente'), clubTeam(FILIAL, 'CD Vallobín B', 'VAL B', 'Segunda Regional')],
  appointments: [],
  availableFilials: [],
  verifiedAt: '2026-11-20T10:00:00Z',
  socialLinks: null,
};
const account = { type: 'Club', player: null, coach: null, club, independent: false, verifiedAt: '2026-11-20T10:00:00Z' };

async function openBoxOffice(page: Page, path = '/club/taquilla') {
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/clubs/me': () => club,
    'GET /api/clubs/me/attendance': () => attendance,
    'GET /api/clubs/me/attendance/export': () => 'libro',
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: /Taquilla/ })).toBeVisible();
  return api;
}

const switcher = (page: Page) => page.getByRole('button', { name: 'Cambiar de equipo' });
const playedTable = (page: Page) => page.getByRole('heading', { name: 'Partidos jugados en casa' }).locator('xpath=ancestor::section[1]');

test.describe('taquilla del club por equipos', () => {
  test('se abre con el primer equipo y, al cambiarlo, solo salen sus partidos y la dirección lo recuerda', async ({ page }) => {
    await openBoxOffice(page);

    await expect(switcher(page)).toContainText('CD Vallobín');
    await expect(switcher(page)).toContainText('Regional Preferente · Temporada 2026-27');
    await expect(playedTable(page)).toContainText('CD Vallobín - CD Lealtad');
    await expect(playedTable(page)).not.toContainText('UD Llanera B');

    await switcher(page).click();
    const menu = page.getByRole('menu', { name: 'Cambiar de equipo' });
    await expect(menu.getByRole('menuitemradio')).toHaveText([/Todo el club/, /CD Vallobín\s*Regional/, /CD Vallobín B/]);
    await expect(menu.getByRole('menuitem', { name: /Añadir equipos al club/ })).toBeVisible();
    await menu.getByRole('menuitemradio', { name: /CD Vallobín B/ }).click();

    await expect(page).toHaveURL(new RegExp(`equipo=${FILIAL}`));
    await expect(playedTable(page)).toContainText('CD Vallobín B - UD Llanera B');
    await expect(playedTable(page)).not.toContainText('CD Lealtad');

    await page.reload();
    await expect(switcher(page)).toContainText('CD Vallobín B');

    // Todo el club: cada partido dice de qué equipo es.
    await switcher(page).click();
    await page.getByRole('menuitemradio', { name: /Todo el club/ }).click();
    await expect(page).toHaveURL(/equipo=todos/);
    await expect(playedTable(page)).toContainText('UD Llanera B');
    await expect(playedTable(page)).toContainText('CD Lealtad');
    await expect(playedTable(page)).toContainText('Total apuntado');
  });

  test('«Añadir equipos al club» lleva a los equipos de «Mi club»', async ({ page }) => {
    await openBoxOffice(page);
    await switcher(page).click();
    await page.getByRole('menuitem', { name: /Añadir equipos al club/ }).click();

    await expect(page).toHaveURL(/\/#equipos$/);
    await expect(page.locator('#equipos')).toBeInViewport();
  });

  test('exportar: se marcan los partidos en la tabla y se descarga el Excel con ese nombre', async ({ page }) => {
    const api = await openBoxOffice(page);
    await page.getByRole('button', { name: 'Exportar', exact: true }).click();

    const dialog = page.getByRole('dialog', { name: 'Exportar la taquilla' });
    await expect(dialog.locator('tbody tr')).toHaveCount(2);
    await expect(dialog.getByRole('button', { name: 'Exportar 2 partidos' })).toBeEnabled();
    await expect(dialog).toContainText('Taquilla CD Vallobín 2026-27.xlsx');

    await dialog.getByRole('checkbox', { name: 'Exportar CD Vallobín - Real Titánico' }).uncheck();
    await expect(dialog.locator('tfoot')).toContainText('1500,00');

    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Exportar 1 partido' }).click();
    expect((await download).suggestedFilename()).toBe('Taquilla CD Vallobín - CD Lealtad 22-11-2026.xlsx');

    const [call] = api.callsTo('GET /api/clubs/me/attendance/export');
    expect(call.query.get('format')).toBe('xlsx');
    expect(call.query.get('teamId')).toBe(FIRST);
    expect(call.query.getAll('matchId')).toEqual(['m-lealtad']);
    await expect(dialog).toBeHidden();
  });

  test('nada se sale de la pantalla, de 280 a 2560 px, ni con el selector ni con la exportación abiertos', async ({ page }) => {
    await openBoxOffice(page, `/club/taquilla?equipo=todos`);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    for (const width of [280, 320, 375, 768, 1024, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await overflow(), `desborde a ${width} px`).toBeLessThanOrEqual(0);
      await expect.poll(() => tableLayoutIssues(page), { message: `tablas a ${width} px` }).toEqual([]);

      await switcher(page).click();
      const menu = page.getByRole('menu', { name: 'Cambiar de equipo' });
      const box = await menu.boundingBox();
      expect(box!.x, `menú fuera por la izquierda a ${width} px`).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `menú fuera por la derecha a ${width} px`).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Exportar', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Exportar la taquilla' });
      await expect(dialog.locator('tbody tr')).toHaveCount(3);
      const panel = await dialog.boundingBox();
      expect(panel!.x + panel!.width, `exportar fuera a ${width} px`).toBeLessThanOrEqual(width + 1);
      expect(await overflow(), `desborde con exportar a ${width} px`).toBeLessThanOrEqual(0);
      await expect.poll(() => tableLayoutIssues(page), { message: `tablas con exportar a ${width} px` }).toEqual([]);
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
    }
  });

  // Con el dedo, siete días de 44 px no caben en la tarjeta del calendario: los partidos del mes van en lista, uno por
  // fila, con su zona de 44 px, y se eligen tocándolos.
  test('con el dedo, los partidos del mes van en lista y se eligen tocando su fila @dedo', async ({ page }) => {
    await openBoxOffice(page);
    const calendar = page.getByRole('heading', { name: 'Partidos en casa' }).locator('xpath=ancestor::section[1]');
    const november = calendar.getByRole('list', { name: 'Partidos en casa de noviembre de 2026' });
    await expect(november.getByRole('button', { name: /vs CD Lealtad/ })).toHaveAttribute('aria-pressed', 'true');

    await calendar.getByRole('button', { name: 'Mes anterior' }).click();
    const titanico = calendar.getByRole('list', { name: 'Partidos en casa de octubre de 2026' }).getByRole('button', { name: /vs Real Titánico/ });
    await titanico.click();
    await expect(titanico).toHaveAttribute('aria-pressed', 'true');
    const row = await titanico.boundingBox();
    expect(row!.height, 'la fila del partido mide menos de 44 px de alto').toBeGreaterThanOrEqual(44);
  });
});
