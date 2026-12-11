import { expect, type Page, test } from '@playwright/test';
import { LAYOUT_WIDTHS, tableLayoutIssues } from './support/layout';
import { fakeJwt, mockApi, reply } from './support/mockApi';

const SQUAD_ID = '44444444-4444-4444-8444-444444444444';
const TEAM_ID = '33333333-3333-4333-8333-333333333333';
const COACH_ID = '55555555-5555-4555-8555-555555555555';

type Position = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';
interface Ficha { id: string; fullName: string; position: Position; status: 'Active' | 'Left'; leftOn: string | null }

/**
 * La plantilla en la API simulada: cada cambio de una ficha (desde esta página o de otro técnico) sube la huella, como
 * hace la API de verdad.
 */
function squadServer() {
  const fichas: Ficha[] = [
    { id: 'p-alfonso', fullName: 'Alfonso Rueda García', position: 'Goalkeeper', status: 'Active', leftOn: null },
    { id: 'p-aldo', fullName: 'Aldo Fabián', position: 'Defender', status: 'Active', leftOn: null },
    { id: 'p-german', fullName: 'Germán García González', position: 'Defender', status: 'Active', leftOn: null },
    { id: 'p-jorge', fullName: 'Jorge Fernandez Mon', position: 'Forward', status: 'Active', leftOn: null },
  ];
  let version = 1;
  const stamp = () => `huella-${version}`;
  const change = (id: string, patch: Partial<Ficha>) => {
    Object.assign(fichas.find((f) => f.id === id)!, patch);
    version++;
  };

  const playerDto = (f: Ficha) => ({
    id: f.id, fullName: f.fullName, position: f.position, shirtNumber: null, fromRoster: true, linked: false, linkedPlayerName: null,
    status: f.status, injury: null, inviteCode: null, photoUrl: null, leftOn: f.leftOn,
  });
  const summary = () => ({
    id: SQUAD_ID, teamId: TEAM_ID, teamName: 'CD Vallobín', teamShortName: 'VAL', teamCrestUrl: null, competitionId: 'comp-1',
    competitionName: '1ª AsturFútbol', competitionLevel: 'Regional', seasonId: 'season-2026', seasonLabel: '2026/2027',
    visibility: 'Public', playersCount: fichas.filter((f) => f.status === 'Active').length, staffCount: 1, myRole: 'HeadCoach',
  });
  const detail = () => ({
    summary: summary(), canInvitePlayers: true, canManage: true, canSupervise: true, canGrantAccess: true, callUpSize: null,
    staff: [{ coachId: COACH_ID, displayName: 'Abel Pablo', role: 'HeadCoach', joinedAt: '2026-08-01T00:00:00Z', validUntil: null, photoUrl: null }],
    players: fichas.filter((f) => f.status === 'Active').map(playerDto),
    leftPlayers: fichas.filter((f) => f.status === 'Left').map(playerDto),
    stamp: stamp(),
  });
  const seasonTable = () => ({
    squad: summary(), teamMatchesPlayed: 13, internalSheets: 8, officialSheets: 13,
    // Con tarjetas, nota y un lesionado: lo que más ocupa junto al nombre.
    rows: fichas.map((f, i) => ({
      player: playerDto(f), matches: 10 - i, starts: 10 - i, minutes: 900 - i * 90, goals: i, assists: 0, yellowCards: i % 2, redCards: i === 2 ? 1 : 0,
      fouls: 5, averageRating: 5.8, fromInternal: 8, fromOfficial: 2, injured: f.id === 'p-jorge', injury: null,
    })),
  });
  return { fichas, stamp, change, detail, seasonTable };
}

const coach = () => ({
  type: 'Coach',
  player: null,
  coach: { id: COACH_ID, displayName: 'Abel Pablo', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
});

/**
 * useLivePoll programa la siguiente pregunta por la huella cuando acaba la anterior, así que un solo salto del reloj puede
 * llegar antes de que exista ese temporizador y no disparar nada (y el siguiente tardaría 15 s de verdad). Se salta hasta
 * que se cumple lo que se espera.
 */
async function fastForwardUntil(page: Page, assertion: () => Promise<void>) {
  await expect(async () => {
    await page.clock.fastForward(16_000);
    await assertion();
  }).toPass({ timeout: 10_000 });
}

async function openAsCoach(page: Page) {
  const server = squadServer();
  const token = fakeJwt({ email: 'abel@datosfake.test' });
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach() }),
    'GET /api/auth/me': () => coach(),
    'GET /api/squads/:squadId': () => server.detail(),
    'GET /api/squads/:squadId/stamp': () => ({ stamp: server.stamp() }),
    'GET /api/squads/:squadId/season-table': () => server.seasonTable(),
    'GET /api/squads/:squadId/discipline': () => ({
      nextMatchId: null, nextMatchKickoffAt: null, nextMatchday: null, staff: [], cycles: [],
      players: [{ squadPlayerId: 'p-german', next: { cycleYellows: 4, suspension: null, warned: true } }],
    }),
    'GET /api/squads/:squadId/injuries': () => [],
    'GET /api/squads/:squadId/injury-proposals': () => [],
    'GET /api/squads/:squadId/trial-players': () => [],
    // Las fichas abren el botón de importar de la federación, que pregunta de cuál se traerían.
    'GET /api/squads/:squadId/players/import': () => ({
      community: 'Asturias', communityName: 'Asturias', availability: 'Available', category: 'Primera Asturfútbol',
    }),
    'PUT /api/squads/:squadId/players/:playerId': (call, params) => {
      const body = call.body as { fullName: string; position: Position };
      server.change(params.playerId, { fullName: body.fullName, position: body.position });
      return server.detail().players.find((p) => p.id === params.playerId);
    },
    'DELETE /api/squads/:squadId/players/:playerId': (_call, params) => {
      server.change(params.playerId, { status: 'Left', leftOn: '2026-12-06' });
      return reply(200, server.detail().leftPlayers.find((p) => p.id === params.playerId));
    },
  });

  // Las dos listas, agrupadas por posición, como las tiene Diego.
  await page.addInitScript(() => {
    localStorage.setItem('tt.group.squad-season', '1');
    localStorage.setItem('tt.group.squad-players', '1');
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('abel@datosfake.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('Abel-Pablo-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  return { api, server };
}

const subTabs = (page: Page) => page.getByRole('tablist', { name: 'Vista de la plantilla' });
const seasonCard = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Temporada de la plantilla' }) });
const fichasCard = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Fichas e invitaciones' }) });
// Los grupos por posición de una tabla: «Porteros · 1», «Defensas · 2»...
const groupsOf = async (card: ReturnType<typeof seasonCard>) =>
  (await card.locator('tbody td[colspan]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim().split(' — ')[0].toLowerCase());
const rowOf = (card: ReturnType<typeof seasonCard>, name: string) => card.locator('tbody tr').filter({ hasText: name });

// Ninguna anchura, del móvil más estrecho a la pantalla más grande, saca la página por los lados ni deja una tabla con
// un nombre partido por la mitad o algo pisando la columna de al lado.
async function expectNoOverflow(page: Page) {
  for (const width of LAYOUT_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await expect(subTabs(page).or(page.getByRole('button', { name: /Vista de la plantilla/ }))).toBeVisible();
    await expect.poll(() => tableLayoutIssues(page), { message: `tablas a ${width} px` }).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test.describe('plantilla: temporada y fichas', () => {
  test('dos subpestañas, la elegida en la dirección y recordada al volver de otra pestaña de la plantilla', async ({ page }) => {
    const { api } = await openAsCoach(page);
    await page.goto(`/plantillas/${SQUAD_ID}`);

    // Lo primero, la temporada; las fichas no se cargan hasta abrirlas.
    await expect(subTabs(page).getByRole('tab', { name: 'Temporada' })).toHaveAttribute('aria-selected', 'true');
    await expect(seasonCard(page)).toBeVisible();
    await expect(fichasCard(page)).toHaveCount(0);
    expect(api.callsTo('GET /api/squads/:squadId/injuries')).toHaveLength(0);
    await expectNoOverflow(page);

    await subTabs(page).getByRole('tab', { name: 'Fichas e invitaciones' }).click();
    await expect(page).toHaveURL(/[?&]tab=fichas/);
    await expect(fichasCard(page)).toBeVisible();
    await expect(page.getByText('Genera el código personal junto al nombre de cada jugador')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lesionados' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cuerpo técnico' })).toBeVisible();
    await expect(seasonCard(page)).toHaveCount(0);
    await expectNoOverflow(page);

    // Al recargar sigue en las fichas.
    await page.reload();
    await expect(subTabs(page).getByRole('tab', { name: 'Fichas e invitaciones' })).toHaveAttribute('aria-selected', 'true');
    await expect(fichasCard(page)).toBeVisible();

    // Desde otra pestaña de la plantilla, «Plantilla» vuelve a las fichas.
    const mainTabs = page.getByRole('navigation', { name: 'Secciones de la plantilla' });
    await expect(mainTabs.getByRole('link', { name: 'Plantilla' })).toHaveAttribute('href', `/plantillas/${SQUAD_ID}?tab=fichas`);
    await expect(mainTabs.getByRole('link', { name: 'Estadísticas' })).toHaveAttribute('href', `/plantillas/${SQUAD_ID}/estadisticas`);

    // Y el aviso de una posible lesión (#lesiones) abre las fichas, que es donde están los lesionados.
    await page.goto(`/plantillas/${SQUAD_ID}#lesiones`);
    await expect(subTabs(page).getByRole('tab', { name: 'Fichas e invitaciones' })).toHaveAttribute('aria-selected', 'true');
    await subTabs(page).getByRole('tab', { name: 'Temporada' }).click();
    await expect(page).toHaveURL(new RegExp(`/plantillas/${SQUAD_ID}$`));
    await expect(seasonCard(page)).toBeVisible();
  });

  test('un cambio de posición o una baja en las fichas sale enseguida en todos los sitios, sin recargar', async ({ page }) => {
    const { api } = await openAsCoach(page);
    await page.goto(`/plantillas/${SQUAD_ID}?tab=fichas`);
    await expect(fichasCard(page)).toBeVisible();
    // Si la página se recargara, esta marca desaparecería.
    await page.evaluate(() => ((window as unknown as { __sinRecargar: boolean }).__sinRecargar = true));

    // Aldo pasa de defensa a centrocampista.
    await rowOf(fichasCard(page), 'Aldo Fabián').getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('combobox', { name: 'Posición' }).click();
    await page.getByRole('option', { name: 'Centrocampista' }).click();
    const injuriesBefore = api.callsTo('GET /api/squads/:squadId/injuries').length;
    const disciplineBefore = api.callsTo('GET /api/squads/:squadId/discipline').length;
    await fichasCard(page).getByRole('button', { name: 'Guardar' }).click();

    await expect(rowOf(fichasCard(page), 'Aldo Fabián')).toContainText('Centrocampista');
    await expect.poll(() => groupsOf(fichasCard(page))).toEqual(['porteros · 1', 'defensas · 1', 'centrocampistas · 1', 'delanteros · 1']);
    // Los lesionados y las sanciones se vuelven a pedir solos.
    await expect.poll(() => api.callsTo('GET /api/squads/:squadId/injuries').length).toBeGreaterThan(injuriesBefore);
    await expect.poll(() => api.callsTo('GET /api/squads/:squadId/discipline').length).toBeGreaterThan(disciplineBefore);

    // En la temporada ya está con los centrocampistas.
    await subTabs(page).getByRole('tab', { name: 'Temporada' }).click();
    await expect(rowOf(seasonCard(page), 'Aldo Fabián')).toContainText('MED');
    await expect.poll(() => groupsOf(seasonCard(page))).toEqual(['porteros · 1', 'defensas · 1', 'centrocampistas · 1', 'delanteros · 1']);

    // Baja de Germán: sale de los defensas y pasa a «De baja», en las fichas y en la temporada.
    await subTabs(page).getByRole('tab', { name: 'Fichas e invitaciones' }).click();
    await rowOf(fichasCard(page), 'Germán García González').getByRole('button', { name: 'Baja' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Dar de baja' }).click();
    await expect(rowOf(fichasCard(page), 'Germán García González').getByRole('button', { name: 'Reincorporar' })).toBeVisible();
    await expect.poll(() => groupsOf(fichasCard(page))).toEqual(['porteros · 1', 'centrocampistas · 1', 'delanteros · 1', 'de baja · 1']);
    await expect(page.getByText('3 jugadores · 1 en el staff')).toBeVisible();

    await subTabs(page).getByRole('tab', { name: 'Temporada' }).click();
    await expect.poll(() => groupsOf(seasonCard(page))).toEqual(['porteros · 1', 'centrocampistas · 1', 'delanteros · 1', 'de baja · 1']);
    expect(await page.evaluate(() => (window as unknown as { __sinRecargar?: boolean }).__sinRecargar)).toBe(true);
  });

  test('lo que cambia otro técnico desde su cuenta sale solo, con la huella de la plantilla', async ({ page }) => {
    await page.clock.install();
    const { api, server } = await openAsCoach(page);
    await page.goto(`/plantillas/${SQUAD_ID}`);
    await expect(seasonCard(page)).toBeVisible();
    await expect.poll(() => groupsOf(seasonCard(page))).toEqual(['porteros · 1', 'defensas · 2', 'delanteros · 1']);
    await page.evaluate(() => ((window as unknown as { __sinRecargar: boolean }).__sinRecargar = true));

    // Mientras nadie cambia nada, solo se pregunta la huella.
    await fastForwardUntil(page, async () => expect(api.callsTo('GET /api/squads/:squadId/stamp').length).toBeGreaterThan(0));
    const tables = api.callsTo('GET /api/squads/:squadId/season-table').length;

    // Otro miembro del cuerpo técnico pasa a Jorge a defensa.
    server.change('p-jorge', { position: 'Defender' });

    await fastForwardUntil(page, async () => expect(await groupsOf(seasonCard(page))).toEqual(['porteros · 1', 'defensas · 3']));
    await expect(rowOf(seasonCard(page), 'Jorge Fernandez Mon')).toContainText('DEF');
    expect(api.callsTo('GET /api/squads/:squadId/season-table')).toHaveLength(tables + 1);
    expect(await page.evaluate(() => (window as unknown as { __sinRecargar?: boolean }).__sinRecargar)).toBe(true);
    expect(api.unhandled.filter((call) => call.includes(SQUAD_ID))).toEqual([]);
  });
});
