import { expect, test, type Page } from '@playwright/test';
import { expectFingerSized } from './support/accessibility';
import { LAYOUT_WIDTHS, tableLayoutIssues } from './support/layout';
import { fakeJwt, mockApi, reply } from './support/mockApi';

// El acta interna en el campo (11-12-2026): lo escrito sigue en el móvil al recargar, sin cobertura «Guardar acta» lo deja
// pendiente y se manda solo al volver, dos técnicos a la vez no se pisan y, sin conexión, la página se abre con la copia
// del móvil. El service worker, fuera en los demás tests (playwright.config.ts), entra en el de «Preparar para el campo»:
// sin él no se abre la app sin conexión. Desde el 11-12-2026 se abre a la hora del partido, sin esperar al resultado.


const SQUAD = '11111111-1111-4111-8111-111111111111';
const MATCH = '22222222-2222-4222-8222-222222222222';
const HOME = '33333333-3333-4333-8333-333333333333';
const URL = `/plantillas/${SQUAD}/partidos/${MATCH}?tab=interna`;

const team = (id: string, name: string, shortName: string) => ({ id, name, shortName, crestUrl: null });
const squad = {
  id: SQUAD, teamId: HOME, teamName: 'CD Vallobín', teamShortName: 'VAL', teamCrestUrl: null, competitionId: 'comp', competitionName: 'Tercera RFEF · Grupo 2',
  competitionLevel: 'National', seasonId: 'season-2026', seasonLabel: '2026-27', visibility: 'Private', playersCount: 2, staffCount: 1, myRole: 'HeadCoach',
};
const match = {
  id: MATCH, seasonId: 'season-2026', matchday: 13, kickoffAt: '2026-12-06T16:00:00Z', status: 'Played',
  homeTeam: team(HOME, 'CD Vallobín', 'VAL'), awayTeam: team('44444444-4444-4444-8444-444444444444', 'Real Titánico', 'TIT'), homeGoals: 2, awayGoals: 1, venue: 'La Florida',
};
const coach = {
  type: 'Coach', player: null, club: null, independent: false, verifiedAt: '2026-11-20T10:00:00Z',
  coach: { id: 'c1', displayName: 'Abel Pablo', squads: [squad], appointments: [], photoUrl: null },
};
const player = (id: string, fullName: string) => ({
  id, fullName, position: 'Forward', shirtNumber: null, source: 'Manual', linked: false, linkedPlayerName: null, status: 'Active', injury: null, inviteCode: null, photoUrl: null,
});
const players = [player('ana', 'Ana Suárez'), player('bea', 'Bea Prieto')];

interface Line { goals: number; revision: number }
type Entry = { squadPlayerId: string; played: boolean; goals: number; baseVersion?: string | null };
/** El partido de la página; opensAt, la hora a la que se abre el acta si aún no ha empezado (sin líneas guardadas). */
type MatchMock = Omit<typeof match, 'homeGoals' | 'awayGoals'> & { homeGoals: number | null; awayGoals: number | null };
interface SheetOptions { shown?: MatchMock; opensAt?: string }

/**
 * El acta en la API simulada: cada línea con su versión, y el 409 de la API si se escribe sobre otra con otros datos.
 * Sin resultado, las líneas no tienen nota; antes del partido, el acta no se escribe hasta su hora (opensAt).
 */
function sheetServer({ shown = match, opensAt }: SheetOptions = {}) {
  let opens = opensAt ?? null;
  const lines = new Map<string, Line | null>([['ana', opens ? null : { goals: 1, revision: 1 }], ['bea', null]]);
  const version = (id: string) => (lines.get(id) ? `${id}-line.${lines.get(id)!.revision}` : '0');
  const performance = (id: string, line: Line) => ({
    id: `${id}-line`, rating: shown.homeGoals === null ? null : 7, matchId: MATCH, squadId: SQUAD, squadPlayerId: id, playerName: id, position: 'Forward', shirtNumber: null, matchShirtNumber: null,
    teamId: HOME, updatedAt: '2026-12-06T19:00:00Z', started: true, minutesPlayed: 90, goals: line.goals, assists: 0, shots: Math.max(line.goals, 0), shotsOnTarget: line.goals,
    keyPasses: 0, tackles: 0, interceptions: 0, saves: 0, yellowCards: 0, redCard: false, notes: null, fouls: 0, ballLosses: 0, recoveries: 0, passesCompleted: 0, passesAttempted: 0, clearances: 0,
  });
  const sheet = () => ({
    squad, match: shown, canEdit: opens === null, opensAt: opens, teamStats: null, hasCallUp: false, officialSheet: false, callUpDue: false, officialUnmatched: null,
    entries: players.map((p) => {
      const line = lines.get(p.id);
      return { player: p, performance: line ? performance(p.id, line) : null, calledUp: false, suspended: false, suspension: null, officialShirtNumber: null, official: null, version: version(p.id) };
    }),
  });
  const write = (entry: Entry) => {
    const before = lines.get(entry.squadPlayerId);
    lines.set(entry.squadPlayerId, entry.played ? { goals: entry.goals, revision: (before?.revision ?? 0) + 1 } : null);
  };
  return {
    sheet,
    /** Llega la hora del partido: el servidor ya deja escribir el acta. */
    open: () => { opens = null; },
    /** Otro técnico guarda la línea mientras tanto. */
    others: (id: string, goals: number) => write({ squadPlayerId: id, played: true, goals }),
    record: (entries: Entry[]) => {
      const changed = entries.filter((e) => e.baseVersion != null && e.baseVersion !== version(e.squadPlayerId)
        && (e.played ? lines.get(e.squadPlayerId)?.goals !== e.goals : lines.get(e.squadPlayerId) !== null));
      if (changed.length) {
        return reply(409, {
          status: 409, title: 'Conflicto', code: 'sheet.changed_meanwhile',
          detail: `Mientras tanto se ha guardado otra versión de la línea de ${players.find((p) => p.id === changed[0].squadPlayerId)!.fullName}: revisa lo que hay ahora antes de guardar lo tuyo.`,
        });
      }
      entries.forEach(write);
      return sheet();
    },
  };
}

async function openSheet(page: Page, options?: SheetOptions, url = URL) {
  const server = sheetServer(options);
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'abel@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach }),
    'GET /api/auth/me': () => coach,
    [`GET /api/squads/${SQUAD}/matches/${MATCH}/sheet`]: () => server.sheet(),
    [`PUT /api/squads/${SQUAD}/matches/${MATCH}/sheet`]: (call) => server.record((call.body as { entries: Entry[] }).entries),
  });
  await page.goto(`/login?redirect=${encodeURIComponent(url)}`);
  await page.getByLabel('Email').fill('abel@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Acta interna del partido' })).toBeVisible();
  return { server, api };
}

// En el escritorio, la tabla; en el móvil, una ficha por jugador (las dos están en la página; se ve una).
const goalsOf = (page: Page, name: string) => page.getByRole('row', { name: new RegExp(name) }).getByLabel('Goles', { exact: true })
  .or(page.getByLabel(`Goles de ${name}`, { exact: true }))
  .filter({ visible: true });
const playedOf = (page: Page, name: string) => page.getByLabel(`${name} jugó`, { exact: true }).filter({ visible: true });
const saveButton = (page: Page) => page.getByRole('button', { name: 'Guardar acta', exact: true });

test.describe('acta interna en el campo', () => {
  test('la tabla del acta cabe de 280 a 2560 px sin partir un nombre ni pisar la columna de al lado', async ({ page }) => {
    await openSheet(page);
    for (const width of LAYOUT_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => tableLayoutIssues(page), { message: `tablas a ${width} px` }).toEqual([]);
    }
  });

  test('lo escrito sigue al recargar; sin cobertura queda pendiente y se manda solo, solo con lo cambiado', async ({ page }) => {
    const { api } = await openSheet(page);
    await goalsOf(page, 'Ana Suárez').fill('2');

    await page.reload();
    await expect(page.getByText(/sin guardar sigue en la tabla/)).toBeVisible();
    await expect(goalsOf(page, 'Ana Suárez')).toHaveValue('2');

    await api.setOffline(true);
    await saveButton(page).click();
    await expect(page.getByRole('alert').filter({ hasText: 'el acta está guardada en este móvil y se enviará sola' })).toBeVisible();

    await api.setOffline(false);
    await expect(page.getByText('Acta guardada.')).toBeVisible();
    const sent = api.callsTo(`PUT /api/squads/${SQUAD}/matches/${MATCH}/sheet`).at(-1)!.body as { entries: Entry[] };
    expect(sent.entries.map((e) => [e.squadPlayerId, e.goals, e.baseVersion])).toEqual([['ana', 2, 'ana-line.1']]);

    await page.reload();
    await expect(page.getByText(/sin guardar sigue en la tabla/)).toHaveCount(0);
  });

  test('si otro técnico guarda la misma línea a la vez, se enseñan las dos y se elige', async ({ page }) => {
    const { server, api } = await openSheet(page);
    await goalsOf(page, 'Ana Suárez').fill('2');
    server.others('ana', 3);

    await saveButton(page).click();
    const conflict = page.getByRole('alert').filter({ hasText: 'Mientras tanto se ha guardado otra versión' });
    await expect(conflict).toBeVisible();
    await expect(conflict.getByRole('row', { name: /Goles/ })).toContainText(/Goles\s*2\s*3/);
    await expect(saveButton(page)).toBeDisabled();

    await conflict.getByRole('button', { name: 'Quedarme con lo mío' }).click();
    await saveButton(page).click();

    await expect(page.getByText('Acta guardada.')).toBeVisible();
    const sent = api.callsTo(`PUT /api/squads/${SQUAD}/matches/${MATCH}/sheet`).at(-1)!.body as { entries: Entry[] };
    expect(sent.entries.map((e) => [e.squadPlayerId, e.goals, e.baseVersion])).toEqual([['ana', 2, 'ana-line.2']]);
  });

  test('sin conexión, con algo sin enviar, la página se abre con la copia del móvil en el acta interna', async ({ page }) => {
    await openSheet(page);
    await playedOf(page, 'Bea Prieto').check();
    await goalsOf(page, 'Bea Prieto').fill('1');

    // Solo el acta deja de responder (la web sigue llegando): como al abrirla sin cobertura desde la app guardada.
    await page.route(`**/api/squads/${SQUAD}/matches/${MATCH}/sheet`, (route) => route.abort('internetdisconnected'));
    await page.goto(`/plantillas/${SQUAD}/partidos/${MATCH}`);

    await expect(page.getByRole('alert').filter({ hasText: 'es el acta tal como estaba en este móvil' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Acta interna del partido' })).toBeVisible();
    await expect(goalsOf(page, 'Bea Prieto')).toHaveValue('1');
  });

  test.describe('con el service worker', () => {
    test.use({ serviceWorkers: 'allow' });

    test('«Preparar para el campo» guarda el acta y la app: sin conexión se abre, se apunta y se manda al volver', async ({ page }) => {
      const { api } = await openSheet(page);
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });

      await page.getByRole('button', { name: 'Preparar para el campo' }).click();
      await expect(page.getByRole('status').or(page.getByRole('alert')).filter({ hasText: 'Lista para el campo' })).toBeVisible();

      await api.setOffline(true);
      await page.goto(`/plantillas/${SQUAD}/partidos/${MATCH}`);
      await expect(page.getByText('es el acta tal como estaba en este móvil', { exact: false })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Acta interna del partido' })).toBeVisible();

      await goalsOf(page, 'Ana Suárez').fill('3');
      await saveButton(page).click();
      await expect(page.getByRole('alert').filter({ hasText: 'el acta está guardada en este móvil y se enviará sola' })).toBeVisible();

      await api.setOffline(false);
      await expect(page.getByText('Acta guardada.')).toBeVisible();
      const sent = api.callsTo(`PUT /api/squads/${SQUAD}/matches/${MATCH}/sheet`).at(-1)!.body as { entries: Entry[] };
      expect(sent.entries.map((e) => [e.squadPlayerId, e.goals])).toEqual([['ana', 3]]);
    });
  });

  test('con el partido en juego y sin resultado, el cuerpo técnico entra en el acta interna y sabe que falta la oficial', async ({ page }) => {
    const live = { ...match, status: 'Scheduled', kickoffAt: new Date(Date.now() - 30 * 60_000).toISOString(), homeGoals: null, awayGoals: null };
    const { api } = await openSheet(page, { shown: live }, `/plantillas/${SQUAD}/partidos/${MATCH}`);

    const awaiting = page.getByRole('alert').filter({ hasText: 'Estás rellenando el acta interna' });
    await expect(awaiting).toContainText('el acta oficial de la federación todavía no ha llegado');
    await expect(awaiting.getByRole('link', { name: 'Comparador' })).toHaveAttribute('href', /tab=comparador/);

    await playedOf(page, 'Bea Prieto').check();
    await goalsOf(page, 'Bea Prieto').fill('1');
    await saveButton(page).click();
    await expect(page.getByText('Acta guardada.')).toBeVisible();
    const sent = api.callsTo(`PUT /api/squads/${SQUAD}/matches/${MATCH}/sheet`).at(-1)!.body as { entries: Entry[] };
    expect(sent.entries.map((e) => [e.squadPlayerId, e.goals])).toEqual([['bea', 1]]);
  });

  test('antes del partido se ve cuándo se abre y se prepara; a su hora se abre sola, sin recargar', async ({ page }) => {
    const now = Date.now();
    await page.clock.install({ time: now });
    const kickoffAt = new Date(now + 10 * 60_000).toISOString();
    const upcoming = { ...match, status: 'Scheduled', kickoffAt, homeGoals: null, awayGoals: null };
    const { server } = await openSheet(page, { shown: upcoming, opensAt: kickoffAt });

    await expect(page.getByText('El acta interna se abre sola a la hora del partido', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preparar para el campo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Acta en papel' })).toBeVisible();
    await expect(saveButton(page)).toHaveCount(0);

    server.open();
    await page.clock.fastForward('10:01');

    await expect(saveButton(page)).toBeVisible();
    await expect(page.getByText('El acta interna se abre sola a la hora del partido', { exact: false })).toHaveCount(0);
    await playedOf(page, 'Ana Suárez').check();
    await goalsOf(page, 'Ana Suárez').fill('2');
    await saveButton(page).click();
    await expect(page.getByText('Acta guardada.')).toBeVisible();
  });

  test('@dedo las casillas del acta tienen 44 px para el dedo', async ({ page }) => {
    await openSheet(page);
    await expectFingerSized(page);
  });
});
