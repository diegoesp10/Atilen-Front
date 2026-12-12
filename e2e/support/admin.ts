import type { Page } from '@playwright/test';
import type * as Api from '@/types/api';
import type { FederationsDto } from '@/types/federations';
import { fakeJwt, type mockApi } from './mockApi';

// La administración (/jobs) con la API simulada: la sesión del administrador y lo que responde cada apartado, con nombres,
// correos y códigos largos como los de verdad y con los mismos tipos que usa la web.

type Handlers = NonNullable<Parameters<typeof mockApi>[1]>;

/** Deja abierta la sesión del administrador antes de cargar la página. */
export async function signInAsAdmin(page: Page) {
  const session = { token: fakeJwt({ role: 'Admin' }), userName: 'administracion', expiresAt: new Date(Date.now() + 3_600_000).toISOString() };
  await page.addInitScript((value) => sessionStorage.setItem('tt.admin-session', value), JSON.stringify(session));
}

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const inMinutes = (minutes: number) => minutesAgo(-minutes);
const team = (id: string, name: string): Api.SyncTeamRefDto => ({ id, name, crestUrl: null });

const BERGANTINOS = team('t-1', 'Bergantiños Club de Fútbol');
const PORTUGALETE = team('t-2', 'Club Portugalete');
const COMERCIAL = team('t-3', 'Unión Comercial Club de Fútbol');

// --- Trabajos y scrapeos ---

const run = (overrides: Partial<Api.JobRunDto>): Api.JobRunDto => ({
  id: 'run-1', job: 'football-data', manual: false, status: 'succeeded', startedAt: '2026-12-12T18:20:00Z', finishedAt: '2026-12-12T18:24:10Z',
  summary: 'Partidos: 42 actualizados. Clasificaciones: 10. Equipos nuevos: 0.', errors: [], requests: 87, scope: 'Jornada en curso (9 dic – 16 dic)', environment: 'FakeDatos',
  errorsReview: null, errorsReviewedAt: null, ...overrides,
});
const runs = [
  run({}),
  run({ id: 'run-2', status: 'partial', manual: true, scope: 'Temporada completa', errors: ['https://www.futbolasturiano.es/competiciones/tercera-asturfutbol-grupo-1/clasificacion respondió 503'] }),
  run({ id: 'run-3', job: 'official-sheets', status: 'interrupted', finishedAt: null, summary: null, scope: null }),
];
const job = (overrides: Partial<Api.JobDto>): Api.JobDto => ({
  name: 'football-data', title: 'Datos de las ligas', description: 'Calendarios, resultados, clasificaciones y plantillas de futbolasturiano.es.', intervalMinutes: 360, enabled: true,
  running: false, nextRunAt: inMinutes(90), progress: null, lastRun: runs[1], schedule: null, pause: null, realData: true, external: false, ...overrides,
});
const jobs: Api.JobDto[] = [
  job({}),
  job({ name: 'official-sheets', title: 'Actas oficiales', description: 'Las actas de asturfutbol.es de los partidos jugados.', running: true, progress: { current: 'Tercera Asturfútbol · Grupo 1, jornada 12', done: 4, total: 20 }, pause: { until: inMinutes(12), kind: 'rest', reason: 'Descanso entre tandas' } }),
];
const source = (overrides: Partial<Api.ScrapeSourceDto>): Api.ScrapeSourceDto => ({
  provider: 'asturfutbol', hourRequests: 12, maxPerHour: 20, dayRequests: 48, maxPerDay: 60, pausedUntil: inMinutes(45), nextRequestAt: null, last24h: 148, failed24h: 3,
  lastRequestAt: minutesAgo(3), pauseKind: 'blocked', pauseReason: 'La web respondió 403', burstRequests: 4, maxPerBurst: 13, burstRestMinutes: 10, ...overrides,
});
const request = (overrides: Partial<Api.ScrapeRequestDto>): Api.ScrapeRequestDto => ({
  id: 1, at: '2026-12-12T18:21:00Z', provider: 'futbolasturiano', method: 'GET', statusCode: 200, durationMs: 1_342, error: null, jobRunId: 'run-2',
  url: 'https://www.futbolasturiano.es/competiciones/2026-2027/segunda-asturfutbol-grupo-2/calendario?jornada=14&vista=resultados', ...overrides,
});
const overview: Api.JobsOverviewDto = {
  jobs, runs, generatedAt: minutesAgo(0),
  sources: [source({}), source({ provider: 'futbolasturiano', maxPerHour: null, maxPerDay: null, pausedUntil: null, nextRequestAt: null, failed24h: 0 })],
  requests: [request({}), request({ id: 2, provider: 'asturfutbol', statusCode: null, error: 'Se agotó el tiempo de espera', jobRunId: null })],
  ingester: { environment: 'FakeDatos', machine: 'EQUIPO', since: '2026-12-10T09:00:00Z', heartbeatAt: minutesAgo(1), thisProcess: false, thisEnvironmentCanIngest: true },
};
const footballSync: Api.FootballSyncSettingsDto = {
  scheduledScope: 'CurrentRound', daysBack: 3, daysAhead: 4, rostersInRound: false, fullSyncEveryDays: 7, roundFrom: '2026-12-09', roundTo: '2026-12-16', lastFullSyncAt: '2026-12-07T04:00:00Z',
  nextFullSyncAt: '2026-12-14T04:00:00Z', updatedAt: '2026-12-01T10:00:00Z',
  competitions: ['1ª RFEF', '1ª AsturFútbol', '2ª AsturFútbol · Grupo 1', '3ª AsturFútbol · Grupo 4'].map((name, i) => ({ id: `comp-${i}`, name, category: 'Senior', tier: i, group: null })),
};

// --- Descargas en directo ---

const feed = (overrides: Partial<Api.SyncEventDto>): Api.SyncEventDto => ({
  id: 1, at: '2026-12-12T18:22:00Z', kind: 'match', league: 'Tercera Asturfútbol · Grupo 1', text: '', home: BERGANTINOS, away: COMERCIAL, homeGoals: 12, awayGoals: 10, matchday: 14,
  kickoffAt: '2026-12-12T16:00:00Z', matchId: 'm-1', change: 'updated', ...overrides,
});
const sheetItem = (overrides: Partial<Api.SheetQueueItemDto>): Api.SheetQueueItemDto => ({
  matchId: 'm-1', status: 'done', competition: 'Tercera Asturfútbol · Grupo 1', matchday: 12, kickoffAt: '2026-12-06T11:00:00Z', home: BERGANTINOS, away: PORTUGALETE, homeGoals: 0, awayGoals: 1,
  detail: '22 jugadores, 3 goles', attempts: 1, requestedAt: '2026-12-06T13:00:00Z', startedAt: null, finishedAt: '2026-12-06T13:10:00Z', sheetCheckedAt: null, sheetNextCheckAt: null, ...overrides,
});
const jobEvent = (overrides: Partial<Api.JobEventDto>): Api.JobEventDto => ({
  id: 1, at: '2026-12-12T18:22:00Z', text: 'Árbitro y cuerpos técnicos guardados', tone: 'success', home: BERGANTINOS, away: PORTUGALETE, matchId: 'm-1', ...overrides,
});
const liveDownloads: Api.LiveDownloadsDto = {
  generatedAt: minutesAgo(0),
  football: {
    running: true, scope: 'Jornada en curso (9 dic – 16 dic)', startedAt: minutesAgo(2), finishedAt: null, summary: null, done: 3, total: 10, current: 'Tercera Asturfútbol · Grupo 1', errors: [],
    leagues: [
      { name: 'Tercera Asturfútbol · Grupo 1', status: 'running', stage: 'Clasificación', teams: 18, matches: 306, played: 126, standings: 18, roster: 0, error: null },
      { name: 'Segunda Asturfútbol · Grupo 2', status: 'failed', stage: null, teams: 0, matches: 0, played: 0, standings: 0, roster: 0, error: 'La web respondió 503 al pedir la clasificación' },
    ],
    feed: [
      feed({}),
      feed({ id: 2, home: PORTUGALETE, away: BERGANTINOS, homeGoals: null, awayGoals: null, change: 'new' }),
      feed({ id: 3, kind: 'standings', text: 'Clasificación: 18 equipos · líder, Unión Comercial Club de Fútbol', home: null, away: null, matchId: null, matchday: null, change: null }),
      feed({ id: 4, kind: 'team', text: 'Agrupación Deportiva Ribadesella', home: team('t-9', 'Agrupación Deportiva Ribadesella'), away: null, matchId: null, matchday: null, change: 'new' }),
    ],
  },
  sheets: {
    pending: 1, downloading: 1, done: 1, missing: 1, failed: 0, provisional: 1, pausedUntil: inMinutes(9), pauseKind: 'rest', pauseReason: 'Descanso entre tandas', hourRequests: 12, maxPerHour: 20,
    dayRequests: 48, maxPerDay: 60, nextRequestAt: null, burstRequests: 4, maxPerBurst: 13, requestsNeeded: 6, estimatedFinishAt: inMinutes(120),
    items: [
      sheetItem({}),
      sheetItem({ matchId: 'm-2', status: 'provisional', detail: 'El árbitro aún no ha cerrado el acta', sheetCheckedAt: minutesAgo(40), sheetNextCheckAt: inMinutes(320) }),
      sheetItem({ matchId: 'm-3', status: 'downloading', detail: null, startedAt: minutesAgo(1) }),
      sheetItem({ matchId: 'm-4', status: 'pending', detail: null }),
      sheetItem({ matchId: 'm-5', status: 'missing', detail: 'La federación todavía no la ha publicado', homeGoals: null, awayGoals: null }),
    ],
  },
  jobs: [
    { job: job({}), startedAt: null, feed: [] },
    { job: job({ name: 'match-officials', title: 'Árbitros y cuerpos técnicos', description: 'Lo que sale en la ficha de cada partido.', realData: false }), startedAt: minutesAgo(8), feed: [jobEvent({}), jobEvent({ id: 2, tone: 'warning', text: 'El acta no dice quién es el delegado' })] },
    { job: jobs[1], startedAt: minutesAgo(5), feed: [jobEvent({ id: 3 })] },
  ],
};

// --- Aciertos de la previa ---

const tally = (matches: number, hits: number): Api.PreviewTallyDto => ({ matches, hits, misses: matches - hits, exactScores: 14, homeWins: 60, draws: 20 });
const previewAccuracy: Api.PreviewAccuracyStatusDto = {
  seasonLabel: '2026/2027', total: tally(1_268, 702), updatedAt: '2026-12-12T18:25:00Z', pending: 3, job: job({ name: 'preview-accuracy', title: 'Aciertos de la previa', realData: false }),
  leagues: ['Tercera Asturfútbol · Grupo 1', 'Segunda Asturfútbol · Grupo 2'].map((name, i) => ({
    competitionId: `comp-${i}`, name, territory: { id: 'asturias', name: 'Asturias', kind: 'Regional' }, tally: tally(126, 68), lastMatchday: 14, updatedAt: '2026-12-12T18:25:00Z', pending: i,
    matchdays: [{ matchday: 14, tally: tally(9, 5), updatedAt: '2026-12-12T18:25:00Z', pending: i }],
  })),
};

// --- Gente en sesión ---

const session = (overrides: Partial<Api.PresenceSessionDto>): Api.PresenceSessionDto => ({
  sessionId: 's-1', userId: 'u-1', accountType: 'Club', name: 'Club Deportivo Vallobín', email: 'secretaria.administracion@clubdeportivovallobin.es',
  teams: 'CD Vallobín, CD Vallobín B, Unión Deportiva San Claudio', path: '/mi-club/taquilla/2b1c9a7e-5f00-4d1c-9d1e-0a1b2c3d4e5f', device: 'Samsung Internet · Android', status: 'online',
  startedAt: minutesAgo(47), lastSeenAt: minutesAgo(1), ...overrides,
});
const presence: Api.PresenceOverviewDto = {
  online: 1, idle: 1, clubs: 1, coaches: 1, players: 0, matching: 2, generatedAt: minutesAgo(0),
  sessions: [session({}), session({ sessionId: 's-2', userId: 'u-2', accountType: 'Coach', name: 'Maximiliano Fernández-Argüelles Valdediós', email: null, teams: null, path: null, status: 'idle', lastSeenAt: minutesAgo(22) })],
};

/** Mucha gente conectada, con su última señal hace esos minutos. */
export function presenceOf(people: number, lastSeenMinutesAgo: number): Api.PresenceOverviewDto {
  // La misma hora para todos: con un milisegundo de diferencia, el orden por última señal los barajaría en cada respuesta.
  const lastSeenAt = minutesAgo(lastSeenMinutesAgo);
  return { ...presence, online: people, idle: 0, matching: people, sessions: Array.from({ length: people }, (_, i) => session({ sessionId: `s-${i}`, lastSeenAt })) };
}

// --- Licencias y cobros ---

const license = (overrides: Partial<Api.AdminLicenseDto>): Api.AdminLicenseDto => ({
  id: 'l-1', holder: 'Club', holderId: 'c-1', holderName: 'Club Deportivo Vallobín', teamNames: ['CD Vallobín', 'CD Vallobín B', 'Unión Deportiva San Claudio'], state: 'grace', hasAccess: true, contracted: true,
  interval: 'Yearly', autoRenew: true, nextInterval: 'Monthly', staffSeats: 3, nextStaffSeats: 5, trialEndsOn: '2026-10-12', paidUntil: '2027-10-12', renewsOn: '2027-10-12', nextChargeCents: 13_900, owedCents: 13_900,
  owedSince: '2026-12-08', paidCents: 27_800, lastPaymentAt: '2026-10-12T09:15:00Z', provider: 'mock', storagePacks: 1, nextStoragePacks: null, storageLimitBytes: 107_374_182_400, storageUsedBytes: 107_374_182_400,
  teams: 3, nextTeams: 4, ...overrides,
});
const licenses: Api.LicensesOverviewDto = {
  currency: 'EUR', today: '2026-12-12', provider: 'mock',
  summary: { total: 2, trial: 0, paying: 1, grace: 1, unpaid: 0, inactive: 1, owedCents: 13_900, collectedCents: 1_234_500, monthlyRecurringCents: 139_000, pendingCheckouts: 1 },
  licenses: [
    license({}),
    license({
      id: 'l-2', holder: 'Coach', holderName: 'Maximiliano Fernández-Argüelles', teamNames: [], state: 'trial-ended', hasAccess: false, contracted: false, interval: null, nextInterval: null, nextStaffSeats: null, nextTeams: null,
      paidUntil: null, renewsOn: null, nextChargeCents: null, owedCents: 0, owedSince: null, paidCents: 0, lastPaymentAt: null, provider: null, storageLimitBytes: 0, storageUsedBytes: 0,
    }),
  ],
  payments: [
    { id: 'p-1', holder: 'Club', holderName: 'Club Deportivo Vallobín', kind: 'StoragePacks', interval: 'Yearly', staffSeats: 3, storagePacks: 2, teams: 3, amountCents: 13_900, periodPriceCents: 13_900, status: 'Failed', provider: 'mock', createdAt: '2026-12-08T09:15:00Z', paidAt: null, failureReason: 'Tu banco ha rechazado la tarjeta: fondos insuficientes' },
    { id: 'p-2', holder: 'Coach', holderName: 'Maximiliano Fernández-Argüelles', kind: 'Subscription', interval: 'Monthly', staffSeats: 0, storagePacks: 0, teams: 0, amountCents: 0, periodPriceCents: 990, status: 'Paid', provider: 'stripe', createdAt: '2026-12-01T09:15:00Z', paidAt: '2026-12-01T09:16:00Z', failureReason: null },
  ],
};
const paymentEvents: Api.PaymentEventDto[] = [
  { id: 'e-1', provider: 'mock', externalId: 'evt_mock_5c4c3e1e817d42edb4e703b3eaad0c8d', type: 'customer.subscription.deleted', status: 'failed', attempts: 4, receivedAt: '2026-12-08T09:15:00Z', processedAt: null, nextAttemptAt: '2026-12-08T10:15:00Z', error: 'No se encontró la suscripción de ese cliente.', licenseId: 'l-1', holderName: 'Club Deportivo Vallobín', summary: null },
];
const licensingSettings: Api.LicensingSettingsDto = {
  currency: 'EUR', trialDays: 30, trialStaffSeats: 3, maxStaffSeats: 40, expiryAlertDays: [30, 7, 1], provider: 'mock', updatedAt: '2026-12-01T10:00:00Z', includedStorageGb: 50, storagePackGb: 50, maxStoragePacks: 40,
  highlightsPerPlayer: 10, highlightsPerAccount: 200,
  prices: (['Club', 'StaffSeat', 'Team', 'IndividualPlayer', 'IndividualCoach', 'StoragePack'] as const).map((item) => ({ item, monthlyPriceCents: 990, yearlyPriceCents: 9_900, stripeMonthlyPriceId: null, stripeYearlyPriceId: null })),
};

// --- Pases ---

const passEarnings: Api.PlatformPassEarningsDto = {
  salesCount: 128, grossCents: 1_280_000, clubShareCents: 1_024_000, platformShareCents: 256_000, currency: 'EUR',
  clubs: [{ clubId: 'c-1', clubName: 'Agrupación Deportiva Ribadesella', salesCount: 128, grossCents: 1_280_000, clubShareCents: 1_024_000, platformShareCents: 256_000 }],
};
const match = { id: 'm-1', matchday: 12, kickoffAt: '2026-12-06T11:00:00Z', homeTeam: { id: 't-1', name: 'Bergantiños Club de Fútbol' }, awayTeam: { id: 't-3', name: 'Unión Comercial Club de Fútbol' } } as Api.MatchDto;
const historyClubs = [{ id: 'c-1', name: 'Club Deportivo Vallobín' }];
const pass = (overrides: Partial<Api.PassHistoryRowDto>): Api.PassHistoryRowDto => ({
  id: 'pass-1', code: 'PASE-2345-WXYZ', createdAt: '2026-12-01T10:00:00Z', clubId: 'c-1', clubName: 'Club Deportivo Vallobín', teamName: 'Unión Deportiva San Claudio', match, createdBy: 'Maximiliano Fernández-Argüelles',
  fromRequest: true, recipient: 'ojeador.principal@clubdeportivovallobin.es', includesSheet: true, includesVideo: true, allowsDownload: true, priceCents: 1_250, currency: 'EUR', status: 'Redeemed', expiresAt: '2026-12-31T10:00:00Z',
  redeemedAt: '2026-12-02T10:00:00Z', redeemedBy: 'Marcos Díaz', revokedAt: null, paidAt: '2026-12-02T10:00:00Z', paidCents: 1_250, clubShareCents: 1_000, platformShareCents: 250, provider: 'stripe',
  paymentReference: 'pi_3QyL5c4c3e1e817d42edb4e703b3eaad0c8d', ...overrides,
});
const passHistory: Api.PassHistoryDto = {
  total: 1_240, pending: 1, redeemed: 1, revoked: 0, expired: 0, sold: 1, grossCents: 1_250, clubShareCents: 1_000, platformShareCents: 250, currency: 'EUR', clubs: historyClubs,
  passes: [pass({}), pass({ id: 'pass-2', code: 'PASE-8888-ABCD', match: null, fromRequest: false, recipient: null, priceCents: 0, status: 'Pending', redeemedAt: null, redeemedBy: null, paidAt: null, paidCents: null, clubShareCents: null, platformShareCents: null, provider: null, paymentReference: null })],
};
const passTransactions: Api.PassTransactionsDto = {
  total: 2, salesCount: 1, grossCents: 1_250, clubCreditCents: 1_000, platformCents: 250, paidOutCents: 0, pendingBalanceCents: 1_000, inTransitCents: 0, currency: 'EUR', clubs: historyClubs,
  transactions: [
    { id: 'tx-1', occurredAt: '2026-12-02T10:00:00Z', kind: 'Sale', clubId: 'c-1', clubName: 'Club Deportivo Vallobín', description: 'Venta del pase de Bergantiños Club de Fútbol - Unión Comercial Club de Fútbol', passCode: 'PASE-2345-WXYZ', actor: 'Marcos Díaz', grossCents: 1_250, clubCents: 1_000, platformCents: 250, clubBalanceAfterCents: 101_000, currency: 'EUR', provider: 'stripe', reference: 'pi_3QyL5c4c3e1e817d42edb4e703b3eaad0c8d', payoutStatus: null, payoutReference: null, payoutPaidAt: null, payoutFailureReason: null },
    { id: 'tx-2', occurredAt: '2026-12-05T10:00:00Z', kind: 'Payout', clubId: 'c-1', clubName: 'Club Deportivo Vallobín', description: 'Cobro del saldo a la cuenta del banco', passCode: null, actor: 'Club Deportivo Vallobín', grossCents: 0, clubCents: -100_000, platformCents: 0, clubBalanceAfterCents: 1_000, currency: 'EUR', provider: 'stripe', reference: null, payoutStatus: 'Failed', payoutReference: 'po_1QyL5c4c3e1e817d42edb4e703b3eaad0c', payoutPaidAt: null, payoutFailureReason: 'El banco no admite la transferencia' },
  ],
};

// --- Registro de actividad ---

const audit: Api.AuditLogDto = {
  total: 120, page: 1, pageSize: 50, clubs: historyClubs,
  actions: [{ value: 'AdminChange', label: 'Cambio del administrador', group: 'Administración' }],
  entries: [{
    id: 3, occurredAt: '2026-12-10T18:05:00Z', action: 'AdminChange', actionLabel: 'Cambio del administrador', actorKind: 'Admin', actorKindLabel: 'Administración', actorName: 'Administración', clubId: null, clubName: null,
    summary: 'Añadir un tipo de lesión', detail: 'POST /api/admin/injury-types?origen=panel-de-lesiones-de-la-administracion-con-un-valor-muy-largo-sin-espacios',
  }],
};

// --- Vídeos ---

const videos: Api.AdminVideosDto = {
  storage: { provider: 'r2', location: 'atilen-videos-pruebas/fakedatos', directLinks: true }, totalBytes: 7_200_000_000, savedBytes: 4_500_000_000, uploadsInProgress: 1, uploadBytes: 900_000_000,
  videos: [{
    id: 'v-1', matchId: 'm-1', squadId: 's-1', title: 'Bergantiños Club de Fútbol vs Unión Comercial Club de Fútbol 06-12-2026', clubName: 'Club Deportivo Vallobín', teamName: 'Unión Deportiva San Claudio', uploadedBy: 'Maximiliano Fernández-Argüelles',
    part: 'Full', contentType: 'video/mp4', status: 'Ready', progress: 100, sizeBytes: 2_400_000_000, originalSizeBytes: 3_900_000_000, durationSeconds: 5_520, height: 1080, uploadedAt: '2026-12-06T18:00:00Z', views: 3,
    analysis: 'Failed', storageKey: 'fakedatos/videos/5c4c3e1e-817d-42ed-b4e7-03b3eaad0c8d.mp4', processingError: null, analysisFailure: 'Crashed', analyzer: 'Ojeador 2.4.0',
  }],
};

const videoAnalysis: Api.AdminVideoAnalysisDto = {
  analysisId: 'a-1', videoId: 'v-1', status: 'Failed', progress: 62, attempts: 3, analyzer: 'Ojeador 2.4.0', failureCause: 'Crashed', error: 'El analizador se cerró antes de terminar: se quedó sin memoria en la tarjeta gráfica.',
  requestedAt: '2026-12-06T18:30:00Z', startedAt: '2026-12-06T18:31:00Z', finishedAt: '2026-12-06T19:40:00Z', pausedSeconds: 240, workerId: 'trabajador-del-ojeador-5c4c3e1e817d42edb4e703b3eaad0c8d',
  stages: [
    { stage: 'download', seconds: 312, current: false },
    { stage: 'una-etapa-nueva-del-analizador', seconds: 3_780, current: false },
  ],
  diagnostics: { attempt: 3, capturedAt: '2026-12-06T19:40:00Z', text: 'Traceback (most recent call last):\n  File "<analizador>/seguimiento/asociacion_de_jugadores_entre_planos.py", line 412, in asociar\nMemoryError' },
};

// --- Clubes e invitaciones ---

const pilotRequests: Api.PilotRequestDto[] = [{
  id: 'pr-1', clubName: 'Agrupación Deportiva Ribadesella', contactName: 'Maximiliano Fernández-Argüelles', role: 'Coordinador de fútbol base', email: 'secretaria.administracion@agrupaciondeportivaribadesella.es', phone: '600 123 123',
  teams: 'Juvenil, cadete y dos alevines', message: 'Queremos probarlo con el juvenil antes de Navidad.', status: 'New', createdAt: '2026-12-10T10:00:00Z', handledAt: null, invitationId: null, invitationCode: null,
}];
const invitation = (overrides: Partial<Api.ClubInvitationDto>): Api.ClubInvitationDto => ({
  id: 'i-1', code: 'VALLOBIN-7K2M', note: 'Agrupación Deportiva Ribadesella', status: 'available', createdAt: '2026-12-01T10:00:00Z', expiresAt: '2026-12-31T10:00:00Z', usedAt: null, clubName: null, revokedAt: null, teamId: 't-9', ...overrides,
});
const clubs: Api.AdminClubDto[] = [
  { id: 'c-1', name: 'Club Deportivo Vallobín', teamId: 't-5', crestUrl: null, teamNames: ['CD Vallobín', 'CD Vallobín B', 'Unión Deportiva San Claudio'], registeredAt: '2026-11-20T10:00:00Z', verifiedAt: '2026-11-21T10:00:00Z' },
  { id: 'c-2', name: 'Agrupación Deportiva Ribadesella', teamId: 't-9', crestUrl: null, teamNames: ['AD Ribadesella'], registeredAt: '2026-12-10T10:00:00Z', verifiedAt: null },
];

const invitationClubs: Api.InvitationClubDto[] = [
  { name: 'Agrupación Deportiva Ribadesella', teamId: 't-9', registeredAs: null, invitation: invitation({}), teams: [{ id: 't-9', name: 'Agrupación Deportiva Ribadesella', competitionName: 'Segunda Asturfútbol · Grupo 2' }] },
  { name: 'Club Deportivo Vallobín', teamId: 't-5', registeredAs: 'Club Deportivo Vallobín', invitation: null, teams: [{ id: 't-5', name: 'CD Vallobín', competitionName: 'Tercera Asturfútbol · Grupo 1' }] },
];

// --- Moderación ---

const noted = {
  ratingId: 'r-1', refereeId: 'ref-1', refereeName: 'Maximiliano Fernández-Argüelles Valdediós', matchId: 'm-1', kickoffAt: '2026-12-06T11:00:00Z', homeTeamName: 'Bergantiños Club de Fútbol', awayTeamName: 'Unión Comercial Club de Fútbol',
  teamName: 'Unión Comercial Club de Fútbol', ratedBy: { name: 'Marcos Díaz', club: false, staffRole: null }, role: 'Referee' as const, score: 3, hidden: false, hiddenAt: null, ratedAt: '2026-12-07T11:00:00Z',
};
const refereeComments: Api.RefereeCommentsDto = { total: 1, flagged: 1, hidden: 0, comments: [{ ...noted, comment: 'Nos anuló un gol legal y no pitó un penalti claro en el descuento.', flaggedTerms: ['tuercebotas'] }] };
const refereeClips: Api.RefereeClipsAdminDto = {
  total: 1, flagged: 0, hidden: 1,
  clips: [{ ...noted, clipId: 'clip-1', verdict: 'Wrong', call: 'Offside', minute: 93, note: 'El delantero está en línea con el penúltimo defensa.', durationSeconds: 12, status: 'Ready', hidden: true, hiddenAt: '2026-12-08T11:00:00Z', flaggedTerms: [] }],
};
const forbiddenWords: Api.ForbiddenWordsDto = {
  total: 4,
  words: ([['tuercebotas', 'Profanity'], ['paquete', 'Insult'], ['inútil integral', 'Slur'], ['a la salida te espero', 'Threat']] as const).map(([term, kind]) => ({ term, kind, createdAt: '2026-11-01T10:00:00Z' })),
};

// --- Uso de la web ---

const count = (key: string, label: string) => ({ key, label, count: 1_240, visitors: 310 });
const clubCount = { clubId: 'c-1', name: 'Agrupación Deportiva Ribadesella', crestUrl: null, count: 640, visitors: 42 };
const analytics = (from: string, to: string): Api.AnalyticsReportDto => ({
  from, to, clubId: null, scope: 'Actor', totals: { pageViews: 12_840, visitors: 1_310, sessions: 2_420, searches: 310, clicks: 840 },
  days: [{ day: from, pageViews: 320, visitors: 80 }, { day: to, pageViews: 840, visitors: 210 }], pages: [count('match', '/partido/:matchId')], searches: [count('ribadesella', 'agrupación deportiva ribadesella')],
  clicks: [count('tab', 'Pestaña · Clasificación')], entities: [{ type: 'Team', id: 't-9', name: 'Agrupación Deportiva Ribadesella', crestUrl: null, count: 420, visitors: 96 }], actors: [count('Anonymous', 'Sin cuenta')],
  activeClubs: [clubCount], viewedClubs: [clubCount], consents: { total: 140, acceptAll: 90, rejectAll: 30, custom: 20, withAnalytics: 104 }, clubs: [clubCount],
});

// --- Cookies, lesiones, federación y correo ---

const cookies: Api.AdminCookiePolicyDto = {
  version: '2026-11-28', updatedAt: '2026-11-28T10:00:00Z',
  cookies: [
    { id: 'ck-1', name: 'tt.box-office.pending-entries', category: 'Necessary', storage: 'LocalStorage', provider: 'Atilen', purpose: 'Guarda lo que se apunta en la puerta de la taquilla hasta que vuelve la cobertura, para no perder ninguna entrada.', duration: 'Hasta que se manda', sortOrder: 10, requiresConsent: false },
    { id: 'ck-2', name: 'tt.analytics', category: 'Analytics', storage: 'ServiceWorker', provider: 'Atilen', purpose: 'Un identificador aleatorio para contar las visitas.', duration: '13 meses', sortOrder: 20, requiresConsent: true },
  ],
};
const injuryType = (overrides: Partial<Api.AdminInjuryTypeDto>): Api.AdminInjuryTypeDto => ({
  code: 'KneeLigament', label: 'Rotura del ligamento cruzado anterior', averageDays: 240, sortOrder: 10, active: true, injuries: 3, siteKind: null, baseSite: 'Knee', sites: ['Knee', 'Semimembranosus'], graded: true, updatedAt: '2026-11-01T10:00:00Z', ...overrides,
});
const bodySite = (overrides: Partial<Api.AdminBodySiteDto>): Api.AdminBodySiteDto => ({
  code: 'Knee', label: 'Rodilla', kind: 'Joint', region: 'Knee', parent: null, paired: true, agreement: 'Feminine', active: true, sortOrder: 10, injuries: 3, types: 2, children: 1, updatedAt: '2026-11-01T10:00:00Z', ...overrides,
});
const federations: FederationsDto = {
  national: { community: null, name: 'Nacional', email: 'competiciones.nacionales@federacionespanoladefutbol.es', attention: 'Departamento de Competiciones', updatedAt: '2026-11-01T10:00:00Z' },
  communities: [
    { community: 'Asturias', name: 'Asturias', email: 'competiciones@federacionasturianadefutbol.es', attention: null, updatedAt: '2026-11-01T10:00:00Z' },
    { community: 'CastillaLaMancha', name: 'Castilla-La Mancha', email: null, attention: null, updatedAt: null },
  ],
};
const emailSetup: Api.EmailSetupDto = {
  mode: 'test', server: 'smtp.correo-de-la-plataforma.atilen.com:587', sender: 'notificaciones@atilen.com', replyTo: 'soporte@atilen.com', onlyTo: ['@atilen.com', 'secretaria.administracion@clubdeportivovallobin.es'], hasCredentials: true, problem: null,
};

/** Lo que responde la API a cada apartado de la administración. */
export const adminHandlers: Handlers = {
  'GET /api/admin/jobs': () => overview,
  'GET /api/admin/football-sync': () => footballSync,
  'GET /api/admin/live-downloads': () => liveDownloads,
  'GET /api/admin/preview-accuracy': () => previewAccuracy,
  'GET /api/admin/presence': () => presence,
  'GET /api/admin/licenses': () => licenses,
  'GET /api/admin/payment-events': () => paymentEvents,
  'GET /api/admin/licensing-settings': () => licensingSettings,
  'GET /api/admin/pass-earnings': () => passEarnings,
  'GET /api/admin/pass-history': () => passHistory,
  'GET /api/admin/pass-transactions': () => passTransactions,
  'GET /api/admin/audit': () => audit,
  'GET /media/admin/videos': () => videos,
  'GET /media/admin/videos/:videoId/analysis': () => videoAnalysis,
  'GET /api/admin/pilot-requests': () => pilotRequests,
  'GET /api/admin/club-invitations': () => [invitation({}), invitation({ id: 'i-2', code: 'RIBADESELLA-9QXZ', note: null, status: 'used', clubName: 'Club Deportivo Vallobín', expiresAt: null, teamId: null })],
  'GET /api/admin/club-invitations/clubs': () => invitationClubs,
  'GET /api/admin/clubs': () => clubs,
  'GET /api/admin/moderation/referee-comments': () => refereeComments,
  'GET /api/admin/moderation/referee-clips': () => refereeClips,
  'GET /api/admin/moderation/forbidden-words': () => forbiddenWords,
  'GET /api/admin/analytics': ({ query }) => analytics(query.get('from')!, query.get('to')!),
  'GET /api/admin/cookies': () => cookies,
  'GET /api/admin/injury-types': () => [injuryType({}), injuryType({ code: 'Cramp', label: 'Contractura', averageDays: null, sortOrder: 20, active: false, injuries: 0, siteKind: 'Muscle', baseSite: null, sites: [], graded: false })],
  'GET /api/admin/body-sites': () => [bodySite({}), bodySite({ code: 'Semimembranosus', label: 'Esternocleidomastoideo (clavicular)', kind: 'Muscle', region: 'Neck', parent: 'Knee', agreement: 'Masculine', active: false, injuries: 0, types: 0, children: 0 })],
  'GET /api/admin/federations': () => federations,
  'GET /api/admin/email': () => emailSetup,
};
