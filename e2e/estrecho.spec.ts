import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';
import { PUBLIC_HANDLERS, settled } from './support/pages';

// Gráficas y calendarios en un móvil de 360 px: ni la página se desplaza de lado ni una gráfica o una casilla del
// calendario se sale de la pantalla.
test.use({ viewport: { width: 360, height: 740 } });

/** Lo que sobresale por la derecha: la página entera y cada gráfica, lienzo o celda que se ve. */
async function overflow(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const width = document.documentElement.clientWidth;
    const outside = Array.from(document.querySelectorAll<HTMLElement>(sel))
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0 && r.right > width + 1)
      .map((r) => Math.round(r.right - width));
    return { page: document.documentElement.scrollWidth - width, outside };
  }, selector);
}

const tally = (matches: number, hits: number) => ({ matches, hits, misses: matches - hits, exactScores: Math.round(hits / 4), homeWins: Math.round(matches * 0.45), draws: Math.round(matches * 0.25) });
const asturias = { id: 'ter-ast', name: 'Asturias', kind: 'Regional' };
const competition = {
  id: '44444444-4444-4444-8444-444444444444', name: 'Tercera Asturfútbol · Grupo 1', category: 'Absoluta', level: 'Regional', tier: 6, group: '1',
  region: 'Asturias', territory: asturias, sortOrder: 1, seasonId: 'season-2026', seasonLabel: '2026-27', teamsCount: 18,
};
const teamRef = (name: string, shortName: string) => ({ id: crypto.randomUUID(), name, shortName, crestUrl: null });

function previewAccuracy() {
  const matchdays = Array.from({ length: 14 }, (_, i) => ({ matchday: i + 1, tally: tally(9, 4 + (i % 4)) }));
  const leagues = ['Primera RFEF · Grupo 1', 'Segunda RFEF · Grupo 1', 'Tercera RFEF · Grupo 2', 'Primera Asturfútbol', 'Segunda Asturfútbol · Grupo 1', 'Tercera Asturfútbol · Grupo 1']
    .map((name, i) => ({ competitionId: i === 5 ? competition.id : crypto.randomUUID(), name, territory: asturias, tally: tally(120, 55 + i * 3) }));
  const confidence = [30, 40, 50, 60, 70].map((from, i) => ({ fromPercent: from, toPercent: i === 4 ? null : from + 10, averageProbability: (from + 5) / 100, tally: tally(40, 12 + i * 5) }));
  const matches = Array.from({ length: 9 }, (_, i) => ({
    matchId: crypto.randomUUID(), matchday: 14, kickoffAt: '2026-12-06T16:00:00Z',
    homeTeam: teamRef(`Club Deportivo Local Número ${i + 1}`, `L${i}`), awayTeam: teamRef(`Unión Deportiva Visitante ${i + 1}`, `V${i}`),
    homeGoals: i % 3, awayGoals: 1, pick: i % 2 ? 'Home' : 'Draw', pickProbability: 0.42, mostLikelyScore: '1-1', hit: i % 2 === 0, exactScore: i === 4,
  }));
  return {
    seasonLabel: '2026-27', total: tally(720, 340), leagues, matchdays, confidence, teams: [],
    competition: { competitionId: competition.id, name: competition.name, tally: tally(126, 60), matchdays, playedMatchdays: [14, 13, 12], matchday: 14, matches },
  };
}

const squadId = '55555555-5555-4555-8555-555555555555';
const filialSquadId = '66666666-6666-4666-8666-666666666666';
const clubTeams = [
  { teamId: '33333333-3333-4333-8333-333333333333', teamName: 'Club Deportivo Vallobín', teamShortName: 'VAL', crestUrl: null, squadId },
  { teamId: '77777777-7777-4777-8777-777777777777', teamName: 'Club Deportivo Vallobín B', teamShortName: 'VAB', crestUrl: null, squadId: filialSquadId },
];
const club = {
  id: '22222222-2222-4222-8222-222222222222', name: 'Club Deportivo Vallobín', appointments: [], availableFilials: [], verifiedAt: '2026-11-20T10:00:00Z', socialLinks: null,
  teams: clubTeams.map((t) => ({
    teamId: t.teamId, teamName: t.teamName, teamShortName: t.teamShortName, teamCrestUrl: null, competitionId: competition.id, competitionName: competition.name,
    seasonId: 'season-2026', seasonLabel: '2026-27', seasonEndsOn: '2027-06-30', squadId: t.squadId, activeAppointments: 1, activePlayers: 20,
    license: 'Active', licenseValidUntil: '2027-06-30',
  })),
};
const account = { type: 'Club', player: null, coach: null, club, independent: false, verifiedAt: '2026-11-20T10:00:00Z' };

/** Una semana cargada desde hoy: entrenamientos de los dos equipos cada tarde y un partido de cada uno el sábado. */
function agendaItems() {
  const items: unknown[] = [];
  const day = (offset: number, hour: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    date.setHours(hour, 0, 0, 0);
    return date;
  };
  for (let offset = -1; offset < 12; offset++) {
    for (const [index, team] of clubTeams.entries()) {
      const startsAt = day(offset, 18 + index);
      const endsAt = new Date(startsAt.getTime() + 90 * 60_000);
      items.push({
        teamId: team.teamId, squadId: team.squadId,
        event: {
          kind: 'Training', startsAt: startsAt.toISOString(), done: offset < 0, match: null, callUp: null,
          training: {
            id: crypto.randomUUID(), squadId: team.squadId, seriesId: null, kind: 'Season', kindLabel: 'Temporada', title: 'Entrenamiento de finalización y presión tras pérdida',
            startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), durationMinutes: 90, location: 'Campo municipal de La Florida', itemsCount: 5, plannedMinutes: 85,
            started: offset < 0, finished: offset < 0, counts: { expected: 18, willMiss: 1, attended: 0, missed: 0, injured: 1, players: 20 }, mine: null,
          },
        },
      });
    }
    if (offset === 5) {
      for (const team of clubTeams) {
        const kickoff = day(offset, 12);
        items.push({
          teamId: team.teamId, squadId: team.squadId,
          event: {
            kind: 'Match', startsAt: kickoff.toISOString(), done: false, training: null, callUp: null, isNext: true,
            match: {
              id: crypto.randomUUID(), seasonId: 'season-2026', matchday: 15, kickoffAt: kickoff.toISOString(), status: 'Scheduled', homeGoals: null, awayGoals: null,
              homeTeam: teamRef(team.teamName, team.teamShortName), awayTeam: teamRef('Real Titánico de Laviana Fútbol', 'TIT'), venue: 'La Florida',
            },
          },
        });
      }
    }
  }
  return items;
}

test.describe('a 360 px', () => {
  test('las gráficas de los aciertos de la previa caben en la pantalla', async ({ page }) => {
    await mockApi(page, {
      ...PUBLIC_HANDLERS,
      'GET /api/competitions': () => [competition],
      'GET /api/league/preview-accuracy': () => previewAccuracy(),
      // La vista de la liga pide su clasificación aunque enseñe otra pestaña; sin partidos, vacía.
      'GET /api/league/table': () => ({
        season: { id: 'season-2026', label: '2026-27', competitionId: competition.id, competitionName: competition.name, level: 'Regional', region: 'Asturias', startsOn: '2026-08-01', endsOn: '2027-06-30' },
        standings: [], notice: null, zones: [],
      }),
    });
    await page.goto('/liga?vista=aciertos');
    await settled(page);
    // Las gráficas (AppChart) son div con role="img"; los iconos, svg.
    await expect(page.getByRole('img', { name: 'Porcentaje de aciertos de la previa en cada liga' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Aciertos de la previa por jornada y acumulados' })).toBeVisible();
    expect(await overflow(page, 'div[role="img"], div[role="img"] canvas, div[role="img"] svg')).toEqual({ page: 0, outside: [] });
  });

  test('el calendario de la agenda del club cabe en la pantalla, con sus eventos', async ({ page }) => {
    const token = fakeJwt({ email: 'secretaria@vallobin.es' });
    await mockApi(page, {
      'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
      'GET /api/auth/me': () => account,
      'GET /api/clubs/me': () => club,
      'GET /api/clubs/me/agenda': () => ({ seasonLabel: '2026-27', teams: clubTeams, items: agendaItems() }),
      'GET /api/trainings/catalog': () => ({ kinds: [], exerciseTypes: [], minDurationMinutes: 30, maxDurationMinutes: 180, maxItems: 30, maxSeriesSessions: 40 }),
    });
    await page.goto('/login?redirect=/club/agenda');
    await page.getByLabel('Email').fill('secretaria@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/club/agenda');
    await settled(page);

    await expect(page.getByText('Entrenamiento de finalización y presión tras pérdida').first()).toBeVisible();
    expect(await overflow(page, 'main *')).toEqual({ page: 0, outside: [] });

    // El mes, como el del iPhone: la cuadrícula con un punto por cada cosa y, debajo, lo del día elegido (hoy).
    await page.getByRole('tab', { name: 'Mes' }).click();
    await expect(page.getByRole('grid', { name: /^[A-Z][a-z]+ de \d{4}$/ })).toBeVisible();
    await expect(page.locator('[role="gridcell"][aria-current="date"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Entrenamiento de finalización y presión tras pérdida').first()).toBeVisible();
    expect(await overflow(page, 'main *')).toEqual({ page: 0, outside: [] });
  });

  test('«Adjuntar una jugada» a la nota del árbitro cabe de 280 a 360 px, con todo a la vista', async ({ page }) => {
    await mockApi(page, refereeClipHandlers());
    await page.goto(`/login?redirect=${encodeURIComponent(`/plantillas/${clipSquad.id}/partidos/${clipMatch.id}?tab=arbitros`)}`);
    await page.getByLabel('Email').fill('abel@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get('tab') === 'arbitros');
    await settled(page);

    await page.getByRole('button', { name: 'Adjuntar una jugada' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: /Adjuntar una jugada a la nota de/ })).toBeVisible();
    for (const width of [280, 320, 360]) {
      await page.setViewportSize({ width, height: 740 });
      await expect(dialog.getByLabel('Inicio')).toBeVisible();
      for (const name of ['Inicio', 'Final', 'Decisión', 'Minuto', 'Qué se ve']) await expect(dialog.getByLabel(name, { exact: false }).first()).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Adjuntar a la nota' })).toBeVisible();
      expect(await overflow(page, '[role="dialog"] *'), `a ${width} px`).toEqual({ page: 0, outside: [] });
      // Nada se sale de la ventana ni la obliga a desplazarse de lado.
      expect(await dialog.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const out = Array.from(el.querySelectorAll<HTMLElement>('*')).filter((child) => {
          const r = child.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.right > box.right + 1 || r.left < box.left - 1);
        });
        return out.map((child) => child.outerHTML.slice(0, 80));
      }), `a ${width} px`).toEqual([]);
    }
  });
});

const clipSquad = {
  id: '88888888-8888-4888-8888-888888888888', teamId: clubTeams[0].teamId, teamName: 'CD Vallobín', teamShortName: 'VAL', teamCrestUrl: null, competitionId: competition.id,
  competitionName: competition.name, competitionLevel: 'Regional', seasonId: 'season-2026', seasonLabel: '2026-27', visibility: 'Private', playersCount: 0, staffCount: 1, myRole: 'HeadCoach',
};
const clipMatch = {
  id: '99999999-9999-4999-8999-999999999999', seasonId: 'season-2026', matchday: 13, kickoffAt: '2026-12-06T16:00:00Z', status: 'Played', venue: 'La Florida',
  homeTeam: { id: clipSquad.teamId, name: 'CD Vallobín', shortName: 'VAL', crestUrl: null }, awayTeam: teamRef('Real Titánico de Laviana Fútbol', 'TIT'), homeGoals: 2, awayGoals: 1,
};

/** Un técnico de la plantilla con la nota del árbitro por poner y el vídeo del partido subido por su equipo. */
function refereeClipHandlers() {
  const coach = {
    type: 'Coach', player: null, club: null, independent: false, verifiedAt: '2026-11-20T10:00:00Z',
    coach: { id: 'c1', displayName: 'Abel Pablo', squads: [clipSquad], appointments: [], photoUrl: null },
  };
  const video = {
    id: 'v1', matchId: clipMatch.id, squadId: clipSquad.id, teamId: clipSquad.teamId, teamName: 'CD Vallobín', part: 'Full', title: 'CD Vallobín vs Real Titánico de Laviana Fútbol 06-12-2026',
    fileName: 'partido.mp4', contentType: 'video/mp4', sizeBytes: null, uploadedAt: '2026-12-07T10:00:00Z', uploadedBy: 'Abel Pablo', access: 'Owner', canWatch: true, canDownload: true,
    canDelete: true, status: 'Ready', progress: 100, originalSizeBytes: null, durationSeconds: 5760, height: 1080, processingError: null, views: 0, canSeeViewers: true,
  };
  return {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'abel@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach }),
    'GET /api/auth/me': () => coach,
    [`GET /api/squads/${clipSquad.id}/matches/${clipMatch.id}/sheet`]: () => ({
      squad: clipSquad, match: clipMatch, canEdit: true, opensAt: null, teamStats: null, hasCallUp: false, officialSheet: false, callUpDue: false, officialUnmatched: null, entries: [],
    }),
    [`GET /api/matches/${clipMatch.id}/officials`]: () => ({
      matchId: clipMatch.id, homeTeam: clipMatch.homeTeam, awayTeam: clipMatch.awayTeam, categoryKey: '3a-asturfutbol', category: 'Tercera Asturfútbol', played: true,
      canRate: true, needsLicense: false, raterTeamId: clipSquad.teamId, raterTeamName: 'CD Vallobín',
      officials: [{
        refereeId: 'r1', name: 'María de los Ángeles Fernández-Villaverde Suárez', role: 'Referee', average: 6.4, ratings: 12, teamRatings: [], myScore: null, myNoVote: false, myClipsLeft: 5,
      }],
    }),
    [`GET /api/matches/${clipMatch.id}/videos`]: () => [video],
    'POST /media/videos/:id/ticket': () => ({ videoId: 'v1', ticket: 't', expiresAt: new Date(Date.now() + 3_600_000).toISOString() }),
  };
}
