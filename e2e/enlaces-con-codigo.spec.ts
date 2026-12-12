import { expect, type Page, test } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { LAYOUT_WIDTHS, pageLayoutIssues } from './support/layout';
import { fakeJwt, mockApi, reply } from './support/mockApi';
import { settled } from './support/pages';

// Las páginas a las que se llega con un enlace o un código (la contraseña nueva, verificar la cuenta, la invitación del
// jugador, el código del técnico, el pase, el pago de la licencia y la puerta de la taquilla), en cada estado que pueden
// enseñar: de 280 a 2560 px nada se sale de su tarjeta, ninguna palabra se parte y nada se corta con «…». Con nombres y
// correos largos, como los de verdad.

type Handlers = NonNullable<Parameters<typeof mockApi>[1]>;
interface Scenario {
  name: string;
  path: string;
  account?: unknown;
  handlers?: Handlers;
  /** Lo que se ve cuando la página ya está en ese estado. */
  shows: string | RegExp;
  /** Lo que hay que tocar para llegar a él. */
  prepare?: (page: Page) => Promise<void>;
}

const EMAIL = 'secretaria.administracion@clubdeportivovallobin.es';
const PASSWORD = 'Vallobín-2026!';
const VERIFIED = '2026-11-20T10:00:00Z';
const error = (status: number, detail: string, code = 'e2e.error') => () => reply(status, { status, detail, code });
const teamRef = (id: string, name: string, shortName: string) => ({ id, name, shortName, crestUrl: null });

// --- Cuentas ---

const TEAM_ID = '33333333-3333-4333-8333-333333333333';
const SQUAD_ID = '55555555-5555-4555-8555-555555555555';
const playerSquad = {
  squadId: SQUAD_ID, squadPlayerId: '66666666-6666-4666-8666-666666666666', teamId: TEAM_ID, teamName: 'Unión Deportiva San Claudio', teamShortName: 'SCL', teamCrestUrl: null,
  competitionId: 'comp-1', competitionName: 'Tercera Asturfútbol · Grupo 1', competitionLevel: 'Regional', seasonId: 'season-2026', seasonLabel: '2026-27',
  shirtNumber: 9, visibility: 'Private', rosterEntryId: null,
};
const playerOf = (squad: typeof playerSquad | null) => ({
  type: 'Player', coach: null, club: null, independent: !squad, verifiedAt: VERIFIED,
  player: { id: '11111111-1111-4111-8111-111111111111', displayName: 'Marcos Díaz', position: 'Forward', birthDate: null, photoUrl: null, publicProfile: false, squad },
});
const player = playerOf(null);
const coach = {
  type: 'Coach', player: null, club: null, independent: true, verifiedAt: VERIFIED,
  coach: { id: '77777777-7777-4777-8777-777777777777', displayName: 'Maximiliano Fernández-Argüelles', squads: [], appointments: [], photoUrl: null },
};
const club = {
  type: 'Club', player: null, coach: null, independent: false, verifiedAt: VERIFIED,
  club: { id: '22222222-2222-4222-8222-222222222222', name: 'Club Deportivo Vallobín', teams: [], appointments: [], availableFilials: [], verifiedAt: VERIFIED, socialLinks: null },
};

// --- Invitación y pase ---

const invite = {
  squadId: SQUAD_ID, teamId: TEAM_ID, teamName: 'Unión Deportiva San Claudio', teamCrestUrl: null, competitionName: 'Tercera Asturfútbol · Grupo 1', seasonLabel: '2026-27',
  player: {
    id: 'p1', fullName: 'Maximiliano Fernández-Argüelles Valdediós', position: 'Midfielder', shirtNumber: 8, source: 'Manual', linked: false, linkedPlayerName: null,
    status: 'Active', injury: null, inviteCode: null, photoUrl: null,
  },
};
const PASS_CODE = 'ABCD2345EFGH';
const pass = {
  code: PASS_CODE, status: 'Pending', squadId: SQUAD_ID, teamId: TEAM_ID, teamName: 'Unión Deportiva San Claudio B', clubName: 'Unión Deportiva San Claudio',
  match: {
    id: 'm1', seasonId: 'season-2026', matchday: 13, kickoffAt: '2026-12-06T16:00:00Z', status: 'Played', homeGoals: 2, awayGoals: 1, venue: 'La Florida',
    homeTeam: teamRef(TEAM_ID, 'Unión Deportiva San Claudio', 'SCL'), awayTeam: teamRef('t2', 'Real Avilés Industrial ‘B’', 'AVB'),
  },
  includesSheet: true, includesVideo: true, allowsDownload: true, priceCents: 0, currency: 'EUR', expiresAt: '2026-12-31T22:59:00Z',
  mine: false, forSomeoneElse: false, clubCanCharge: true, sentByCoach: null as string | null,
};
const passPage = (name: string, shows: string | RegExp, changes: Partial<typeof pass>, prepare?: Scenario['prepare']): Scenario => ({
  name: `pase: ${name}`, path: `/pase/${PASS_CODE}`, account: player, shows, prepare, handlers: { 'GET /api/passes/:code': () => ({ ...pass, ...changes }) },
});

// --- Pago de la licencia ---

const paymentEvent = (id: string, type: string, status: string, summary: string | null, failure: string | null = null) => ({
  id, provider: 'mock', externalId: `evt_${id}`, type, status, attempts: 1, receivedAt: '2026-12-11T18:20:00Z', processedAt: null, nextAttemptAt: null, error: failure,
  licenseId: 'lic-1', holderName: 'Club Deportivo Vallobín', summary,
});
const checkout = {
  sessionId: 'cs_1', url: '', holder: 'Club', holderName: 'Club Deportivo Vallobín',
  teamNames: ['CD Vallobín', 'CD Vallobín B', 'CD Vallobín Juvenil'], interval: 'Yearly', staffSeats: 3, amountCents: 13_900, periodPriceCents: 13_900,
  firstChargeOn: '2026-12-12', currency: 'EUR', provider: 'mock', status: 'Pending', events: [] as unknown[], storagePacks: 0, teams: 2,
};
const payment = (name: string, shows: string | RegExp, changes: Partial<typeof checkout>, extra: Partial<Scenario> = {}): Scenario => ({
  name: `pago: ${name}`, path: '/pago/cs_1', account: club, shows, ...extra,
  handlers: { 'GET /api/licensing/checkout/:id': () => ({ ...checkout, ...changes }), ...extra.handlers },
});
const payWith = (card: string) => async (page: Page) => {
  await page.getByRole('button', { name: new RegExp(card) }).click();
  await page.getByRole('button', { name: /^Pagar/ }).click();
};

// --- Puerta de la taquilla ---

const ticket = (id: string, name: string, priceCents: number, count: number) => ({ id, name, priceCents, count, amountCents: count * priceCents, mine: Math.floor(count / 2) });
const boxOffice = {
  matchId: 'm1', teamName: 'Unión Deportiva San Claudio', currency: 'EUR', status: 'Open', canOpen: false, byDoor: true, openedAt: '2026-12-06T15:00:00Z', closedAt: null as string | null,
  match: { ...pass.match, status: 'Scheduled', homeGoals: null, awayGoals: null },
  tickets: [ticket('general', 'General', 500, 1_248), ticket('jubilado', 'Jubilados y desempleados', 300, 187), ticket('infantil', 'Infantil', 150, 64)],
  freeEntries: 312, freeEntriesMine: 100, people: 1_811, revenueCents: 689_700, peopleMine: 849, revenueMineCents: 344_700, otherDevices: 2,
  stamp: 'stamp-1', doorToken: null, doorLinkLastDay: null, own: null,
};
const door = (name: string, shows: string | RegExp, changes: Record<string, unknown>, prepare?: Scenario['prepare']): Scenario => ({
  name: `puerta: ${name}`, path: '/taquilla/PUERTA-1', shows, prepare,
  handlers: {
    'GET /api/box-office/:token': () => ({ ...boxOffice, ...changes }),
    'GET /api/box-office/:token/stamp': () => ({ stamp: boxOffice.stamp }),
    'POST /api/box-office/:token/entries': () => ({ boxOffice: { ...boxOffice, ...changes }, rejected: [] }),
  },
});

const resetLink = { 'POST /api/auth/password/reset/check': () => ({ email: EMAIL }) };

const SCENARIOS: Scenario[] = [
  { name: 'recuperar la contraseña: el formulario', path: '/recuperar-contrasena', shows: 'Mandarme el enlace' },
  {
    name: 'recuperar la contraseña: correo mandado', path: '/recuperar-contrasena', shows: 'Revisa tu correo.',
    handlers: { 'POST /api/auth/password/forgot': () => null },
    prepare: async (page) => {
      await page.getByLabel('Email').fill(EMAIL);
      await page.getByRole('button', { name: 'Mandarme el enlace' }).click();
    },
  },
  { name: 'contraseña nueva: sin el código', path: '/contrasena-nueva', shows: 'Al enlace le falta una parte' },
  { name: 'contraseña nueva: enlace usado', path: '/contrasena-nueva#usado', shows: 'Este enlace ya no vale', handlers: { 'POST /api/auth/password/reset/check': error(409, 'Usado') } },
  { name: 'contraseña nueva: la API falla', path: '/contrasena-nueva#token', shows: 'Volver a intentarlo', handlers: { 'POST /api/auth/password/reset/check': error(503, 'El servicio no está disponible ahora mismo. Prueba dentro de unos minutos.') } },
  {
    name: 'contraseña nueva: el formulario', path: '/contrasena-nueva#token', shows: 'No coincide con la contraseña nueva.', handlers: resetLink,
    prepare: async (page) => {
      await page.getByLabel('Contraseña nueva', { exact: true }).fill('corta');
      await page.getByLabel('Repite la contraseña nueva').fill('otra');
    },
  },
  {
    name: 'contraseña nueva: cambiada con otra cuenta abierta', path: '/contrasena-nueva#token', account: player, shows: 'sigues dentro con tu otra cuenta',
    handlers: { ...resetLink, 'POST /api/auth/password/reset': () => null },
    prepare: async (page) => {
      await page.getByLabel('Contraseña nueva', { exact: true }).fill('Otra-Clave-2027!');
      await page.getByLabel('Repite la contraseña nueva').fill('Otra-Clave-2027!');
      await page.getByRole('button', { name: 'Guardar la contraseña nueva' }).click();
    },
  },
  { name: 'verificar la cuenta: sin el código', path: '/verificar-cuenta', shows: 'Al enlace le falta una parte' },
  { name: 'verificar la cuenta: enlace caducado', path: '/verificar-cuenta#usado', shows: 'Este enlace ya no vale', handlers: { 'POST /api/auth/verify': error(409, 'Usado') } },
  {
    name: 'verificar la cuenta: verificada', path: '/verificar-cuenta#token', shows: 'Cuenta verificada',
    handlers: { 'POST /api/auth/verify': () => ({ type: 'Club', name: 'Unión Deportiva San Claudio de Oviedo', verifiedAt: '2026-09-23T10:00:00Z' }) },
  },
  { name: 'invitación: sin código', path: '/invitacion', account: player, shows: 'Comprobar mi código' },
  { name: 'invitación: la ficha', path: `/invitacion/${PASS_CODE}`, account: player, shows: 'Vincular mi ficha', handlers: { 'GET /api/players/me/invite/:code': () => invite } },
  { name: 'invitación: código que no vale', path: `/invitacion/${PASS_CODE}`, account: player, shows: 'no existe', handlers: { 'GET /api/players/me/invite/:code': error(404, 'Ese código de invitación no existe o ya se ha usado. Pídele otro a tu club.') } },
  { name: 'invitación: jugador ya vinculado', path: `/invitacion/${PASS_CODE}`, account: playerOf(playerSquad), shows: 'Ya estás vinculado a' },
  { name: 'invitación: con una cuenta de técnico', path: `/invitacion/${PASS_CODE}`, account: coach, shows: 'código de acceso para el cuerpo técnico' },
  { name: 'código del técnico', path: '/codigo-acceso', account: coach, shows: 'Cada código solo se puede usar una vez.' },
  { name: 'pase: sin código', path: '/pase', account: player, shows: 'Código del pase' },
  passPage('gratis', 'Canjear gratis', {}),
  passPage('de pago', /Pagar .* y canjear/, { priceCents: 1_250, sentByCoach: 'Maximiliano Fernández-Argüelles' }),
  passPage('confirmar el cobro', 'Se te cobrará', { priceCents: 1_250 }, (page) => page.getByRole('button', { name: /y canjear/ }).click()),
  passPage('ya es tuyo', 'Ir al partido', { mine: true, status: 'Redeemed' }),
  passPage('de otra cuenta', 'ya lo ha canjeado otra cuenta', { status: 'Redeemed' }),
  passPage('caducado', 'caducó sin canjearse', { status: 'Expired' }),
  passPage('el club no puede cobrar', 'cuenta de cobro no está activa', { priceCents: 1_250, clubCanCharge: false }),
  { name: 'pase: código que no vale', path: `/pase/${PASS_CODE}`, account: player, shows: 'No hay ningún pase', handlers: { 'GET /api/passes/:code': error(404, 'No hay ningún pase con ese código.') } },
  payment('la tarjeta', 'Pagar con tarjeta', {}),
  payment('tarjeta rechazada', 'card_declined', {}, {
    prepare: payWith('Rechazada'),
    handlers: { 'POST /api/licensing/checkout/:id/simulate': () => ({ succeeded: false, declineCode: 'card_declined', message: 'Tu banco ha rechazado la tarjeta.' }) },
  }),
  payment('datos de la tarjeta sin poner', 'El número de la tarjeta no es válido.', {}, { prepare: (page) => page.getByRole('button', { name: /^Pagar/ }).click() }),
  payment('autenticación del banco', 'Confirma el pago en tu banco', {}, { prepare: payWith('3D Secure') }),
  payment('prueba sin cobro hoy', 'Suscribirse', { amountCents: 0, firstChargeOn: '2027-01-12', interval: 'Monthly', periodPriceCents: 1_390 }),
  payment('pagado, con los avisos de la pasarela', 'Este pago ya estaba confirmado.', {
    status: 'Paid',
    events: [
      paymentEvent('1', 'checkout.session.completed', 'processed', 'Licencia de club · 3 equipos y 3 técnicos · 139,00 €'),
      paymentEvent('2', 'customer.subscription.deleted', 'failed', null, 'No se encontró la suscripción de ese cliente.'),
    ],
  }),
  payment('la vuelta de Stripe sin confirmar', 'Comprobar el pago', { provider: 'stripe' }, { handlers: { 'POST /api/licensing/checkout/:id/confirm': error(409, 'El pago todavía no consta como completado.') } }),
  payment('licencia individual', 'Licencia individual', { holder: 'Coach', holderName: 'Maximiliano Fernández-Argüelles', teamNames: [], teams: 0, staffSeats: 0, amountCents: 990, periodPriceCents: 990, interval: 'Monthly' }, { account: coach }),
  door('abierta', 'Todo guardado', {}),
  door('con un toque que deshacer', 'Deshacer: Jubilados y desempleados', {}, (page) => page.getByRole('button', { name: /^Entra una persona con entrada Jubilados/ }).click()),
  door('lista para iniciar', 'Cada toque en un botón', { status: 'NotOpened', canOpen: true, openedAt: null }),
  door('sin entradas preparadas', 'El club no ha preparado los tipos de entrada', { status: 'NotOpened', canOpen: true, openedAt: null, tickets: [] }),
  door('antes del día del partido', 'La taquilla todavía no está abierta', { status: 'NotOpened', openedAt: null }),
  door('cerrada', 'Taquilla cerrada', { status: 'Closed', closedAt: '2026-12-06T18:00:00Z' }),
  { name: 'puerta: enlace que no vale', path: '/taquilla/PUERTA-1', shows: 'Este enlace', handlers: { 'GET /api/box-office/:token': error(404, 'Este enlace de la puerta ya no vale. Pídele otro al club.') } },
];

/** Entra con la cuenta del caso (si la lleva), abre su enlace y lo deja en el estado que se mide. */
async function open(page: Page, { path, account, handlers, shows, prepare }: Scenario) {
  await mockApi(page, {
    'GET /api/auth/me': () => account ?? reply(401),
    'GET /api/alerts': () => ({ unread: 0, alerts: [], stamp: 'vacia' }),
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'cuenta@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    ...handlers,
  });
  if (account) {
    await page.goto('/login');
    await page.getByLabel('Email').fill('cuenta@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  }
  await page.goto(path);
  await prepare?.(page);
  await expect(page.getByText(shows).filter({ visible: true }).first()).toBeVisible({ timeout: 10_000 });
  await settled(page);
}

for (const scenario of SCENARIOS) {
  test.describe(scenario.name, () => {
    test('de 280 a 2560 px, todo en su sitio y entero', async ({ page }) => {
      await open(page, scenario);
      for (const width of LAYOUT_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => pageLayoutIssues(page), { message: `a ${width} px` }).toEqual([]);
      }
    });

    test('con el dedo, todo se pulsa y es accesible', { tag: '@dedo' }, async ({ page }) => {
      await open(page, scenario);
      await expectFingerSized(page);
      await expectAccessible(page);
    });
  });
}
