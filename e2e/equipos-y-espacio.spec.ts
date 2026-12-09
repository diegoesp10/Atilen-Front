import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

// Cobro por equipo y espacio de vídeo de cada equipo (09-12-2026): con la licencia pagada, lo que se añade se cobra al
// momento con el método de pago guardado, la parte que queda hasta la renovación; cada equipo tiene su espacio y el club
// se lo amplía, y ve uno a uno los vídeos y las jugadas que lo ocupan. Nada se sale de 280 a 2560 px.

const TEAM_A = '33333333-3333-4333-8333-333333333333';
const TEAM_B = '44444444-4444-4444-8444-444444444444';
const WIDTHS = [280, 375, 768, 1440, 2560];

const catalog = {
  club: { monthlyPriceCents: 990, yearlyPriceCents: 9900 },
  staffSeat: { monthlyPriceCents: 250, yearlyPriceCents: 2500 },
  team: { monthlyPriceCents: 200, yearlyPriceCents: 2000 },
  currency: 'EUR',
  trialDays: 30,
  trialStaffSeats: 3,
  maxStaffSeats: 40,
  renewalGraceDays: 7,
  provider: 'mock',
  individualPlayer: { monthlyPriceCents: 490, yearlyPriceCents: 4900 },
  individualCoach: { monthlyPriceCents: 990, yearlyPriceCents: 9900 },
  storagePack: { monthlyPriceCents: 150, yearlyPriceCents: 1500 },
  includedStorageGb: 50,
  storagePackGb: 50,
  maxStoragePacks: 40,
  highlightsPerPlayer: 10,
  highlightsPerAccount: 200,
  includedTeams: 1,
};

const teamSpace = (teamId: string, teamName: string, usedBytes: number, packs = 0) => {
  const limitBytes = (50 + packs * 50) * 1e9;
  return { teamId, teamName, teamCrestUrl: null, packs, limitBytes, usedBytes, freeBytes: Math.max(0, limitBytes - usedBytes), full: usedBytes >= limitBytes };
};

function clubLicense(packsA = 0, staffSeats = 2) {
  const teams = [teamSpace(TEAM_A, 'Club Deportivo Vallobín', 46e9, packsA), teamSpace(TEAM_B, 'Club Deportivo Vallobín Juvenil B', 50e9)];
  const sum = (key: 'limitBytes' | 'usedBytes' | 'freeBytes' | 'packs') => teams.reduce((total, t) => total + t[key], 0);
  return {
    clubId: 'club',
    clubName: 'Club Deportivo Vallobín',
    status: 'Active',
    trialEndsOn: '2026-11-01',
    paidUntil: '2027-01-08',
    validUntil: '2027-01-08',
    daysLeft: 30,
    contracted: true,
    interval: 'Monthly',
    autoRenew: true,
    nextInterval: null,
    staffSeats,
    nextStaffSeats: null,
    staffLimit: staffSeats,
    staffInUse: 2,
    // Dos equipos: el primero va con la licencia y el juvenil se paga aparte.
    billedTeams: 1,
    nextBilledTeams: null,
    renewsOn: '2027-01-09',
    renewalPriceCents: 990 + 200 + staffSeats * 250 + packsA * 150,
    teams: [
      { teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', teamCrestUrl: null, squadId: 'sq-a', staffCount: 1 },
      { teamId: TEAM_B, teamName: 'Club Deportivo Vallobín Juvenil B', teamCrestUrl: null, squadId: 'sq-b', staffCount: 1 },
    ],
    storage: { includedGb: 50, packGb: 50, packs: sum('packs'), nextPacks: null, limitBytes: sum('limitBytes'), usedBytes: sum('usedBytes'), freeBytes: sum('freeBytes'), full: teams.some((t) => t.full), teams },
  };
}

const clubAccount = {
  type: 'Club',
  player: null,
  coach: null,
  club: { id: 'club', name: 'Club Deportivo Vallobín', teams: [], appointments: [], availableFilials: [], verifiedAt: null, socialLinks: null },
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
};

async function enter(page: Page, path: string, extra: Parameters<typeof mockApi>[1] = {}) {
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'club@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: clubAccount }),
    'GET /api/auth/me': () => clubAccount,
    'GET /api/licensing/status': () => ({ catalog, licenses: [clubLicense()] }),
    ...extra,
  });
  // Precios es pública: se entra por el login y vuelve a la página.
  await page.goto(`/login?redirect=${encodeURIComponent(path)}`);
  await page.getByLabel('Email').fill('club@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  return api;
}

// Lo que ocupa cada equipo: el primero, sus vídeos y tres jugadas (una solo en una nota al árbitro); el juvenil, lleno de vídeos.
function storageReport() {
  const license = clubLicense();
  const clip = (clipId: string, title: string | null, sizeBytes: number, copies: { staff?: number; players?: number; notes?: number }, videoDeleted = false) => ({
    clipId,
    teamId: TEAM_A,
    teamName: 'Club Deportivo Vallobín',
    videoId: 'video-a',
    matchId: 'match-a',
    squadId: 'sq-a',
    title,
    kind: title ? 'Goal' : null,
    matchTitle: 'Club Deportivo Vallobín vs Real Titánico Fútbol Club',
    kickoffAt: '2026-12-06T16:00:00Z',
    startSeconds: 754.3,
    endSeconds: 769,
    durationSeconds: 14.7,
    sizeBytes,
    staffCopies: copies.staff ?? 0,
    playerCopies: copies.players ?? 0,
    refereeNotes: copies.notes ?? 0,
    videoDeleted,
    createdAt: '2026-12-07T10:00:00Z',
  });
  return {
    summary: license.storage,
    teams: [
      { teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', teamCrestUrl: null, videos: 7, sizeBytes: 44e9, uploadingBytes: 0, highlightBytes: 2e9, highlights: 3 },
      { teamId: TEAM_B, teamName: 'Club Deportivo Vallobín Juvenil B', teamCrestUrl: null, videos: 9, sizeBytes: 50e9, uploadingBytes: 0, highlightBytes: 0, highlights: 0 },
    ],
    videos: [],
    uploads: [],
    clips: [
      clip('clip-1', 'Golazo de Pelayo por la escuadra tras una jugada de todo el equipo', 1.2e9, { staff: 1, players: 2 }),
      clip('clip-2', 'Parada de Iyán', 7e8, { players: 1 }, true),
      clip('clip-3', null, 1e8, { notes: 1 }),
    ],
    highlights: 3,
    highlightBytes: 2e9,
  };
}

async function expectNoOverflow(page: Page) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
  }
}

test.describe('cobro por equipo y espacio de cada equipo', () => {
  test('el club amplía el espacio de un equipo y se le cobra al momento lo que queda del periodo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const api = await enter(page, '/licencias', {
      'PUT /api/licensing/club/teams/:teamId/storage-packs': () => ({ license: clubLicense(1), chargedNowCents: 77 }),
    });

    await expect(page.getByText('Club + 1 equipo más + 2 técnicos · mensual')).toBeVisible();
    const juvenil = page.locator(`#equipo-${TEAM_B}`);
    await expect(juvenil.getByText('Sin espacio libre')).toBeVisible();
    // Sus vídeos ocupan todo lo incluido: no se puede bajar de ahí.
    await expect(juvenil.getByRole('button', { name: 'Quitar una ampliación' })).toBeDisabled();

    const first = page.locator(`#equipo-${TEAM_A}`);
    await first.getByRole('button', { name: 'Añadir una ampliación' }).click();
    await first.getByRole('button', { name: 'Ampliar', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Club Deportivo Vallobín pasa a 100 GB desde ya');
    await expect(dialog).toContainText('con el método de pago guardado');
    await dialog.getByRole('button', { name: 'Ampliar', exact: true }).click();

    await expect(page.getByText(/Listo: Club Deportivo Vallobín tiene 100 GB de espacio de vídeo\. Se han cobrado 0,77\s€/)).toBeVisible();
    expect(api.callsTo('PUT /api/licensing/club/teams/:teamId/storage-packs').map((c) => [c.path, c.body])).toEqual([
      [`/api/licensing/club/teams/${TEAM_A}/storage-packs`, { storagePacks: 1 }],
    ]);

    await expectNoOverflow(page);
  });

  test('al añadir técnicos con la licencia pagada se cobra la parte que queda y se dice', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, '/licencias', {
      'PUT /api/licensing/club/staff-seats': () => ({ license: clubLicense(0, 3), chargedNowCents: 129 }),
    });

    await page.getByRole('button', { name: 'Añadir un técnico (Técnicos)', exact: true }).click();
    await page.getByRole('button', { name: 'Añadir', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('1 técnico más desde ya. Hoy se cobran unos');
    await dialog.getByRole('button', { name: 'Añadir', exact: true }).click();

    await expect(page.getByText(/Listo: Club Deportivo Vallobín tiene 3 técnicos\. Se han cobrado 1,29\s€ con el método de pago guardado/)).toBeVisible();
  });

  test('desde el aviso de la campanita, la página de espacio lleva al equipo sin sitio', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, `/club/espacio?equipo=${TEAM_B}`, { 'GET /media/clubs/me/storage': storageReport });

    await expect(page.getByRole('heading', { name: 'Espacio de cada equipo' })).toBeVisible();
    await expect(page.getByText('Club Deportivo Vallobín Juvenil B no tiene sitio.')).toBeVisible();
    const juvenil = page.locator(`#equipo-${TEAM_B}`);
    await expect(juvenil).toHaveClass(/ring-2/);
    await expect(juvenil).toContainText('9 vídeos, 50 GB');
    await expect(page.locator(`#equipo-${TEAM_A}`)).not.toHaveClass(/ring-2/);
    await expect(page.locator(`#equipo-${TEAM_A}`)).toContainText('7 vídeos, 44 GB · 3 jugadas, 2 GB');

    await expectNoOverflow(page);
  });

  test('el club ve las jugadas de cada equipo, lo que ocupan y quién las tiene, y las abre sin el partido', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const api = await enter(page, '/club/espacio', {
      'GET /media/clubs/me/storage': storageReport,
      'POST /media/clubs/me/storage/clips/:clipId/ticket': () => ({ clipId: 'clip-1', ticket: 'ticket-1', expiresAt: '2026-12-09T20:00:00Z' }),
    });

    await page.locator(`#equipo-${TEAM_A}`).getByRole('button', { name: 'Ver cuáles' }).click();
    const list = page.locator('#videos-y-jugadas');
    // Sin vídeos, abre directamente sus jugadas.
    await expect(list.getByText('3 jugadas · 2 GB')).toBeVisible();
    await expect(list.getByText('El cuerpo técnico y 2 jugadores')).toBeVisible();
    await expect(list.getByText('En 1 nota al árbitro')).toBeVisible();
    await expect(list.getByText('Jugada de una nota al árbitro')).toBeVisible();
    await expect(list.getByText('Sin el partido')).toBeVisible();
    await expect(list.getByText('Gol · 12:34,3 – 12:49,0 · 14,7 s').first()).toBeVisible();

    await list.getByRole('button', { name: 'Ver Golazo de Pelayo por la escuadra tras una jugada de todo el equipo' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Club Deportivo Vallobín vs Real Titánico Fútbol Club');
    expect(api.callsTo('POST /media/clubs/me/storage/clips/:clipId/ticket').map((c) => c.path)).toEqual(['/media/clubs/me/storage/clips/clip-1/ticket']);
    await expectNoOverflow(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await dialog.getByRole('button', { name: 'Cerrar' }).first().click();
    await expect(dialog).toBeHidden();
    await expectNoOverflow(page);
  });
});
