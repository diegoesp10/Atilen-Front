import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

// «Mi suscripción» (09-12-2026): en el menú de la cuenta del club y del técnico, con todo lo de su licencia; y el pie,
// centrado, sin que nada se salga de 280 a 2560 px.

const TEAM_A = '33333333-3333-4333-8333-333333333333';
const TEAM_B = '44444444-4444-4444-8444-444444444444';

const catalog = {
  club: { monthlyPriceCents: 4900, yearlyPriceCents: 49000 },
  staffSeat: { monthlyPriceCents: 900, yearlyPriceCents: 9000 },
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

// Cada equipo con su espacio: el primero con una ampliación y casi lleno, el filial con lo incluido.
const teamA = { teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', teamCrestUrl: null, packs: 1, limitBytes: 100e9, usedBytes: 92e9, freeBytes: 8e9, full: false };
const teamB = { teamId: TEAM_B, teamName: 'Club Deportivo Vallobín B', teamCrestUrl: null, packs: 0, limitBytes: 50e9, usedBytes: 5e9, freeBytes: 45e9, full: false };
const storage = { includedGb: 50, packGb: 50, packs: 1, nextPacks: null, limitBytes: 150e9, usedBytes: 97e9, freeBytes: 53e9, full: false, teams: [teamA, teamB] };

const clubLicense = {
  clubId: 'club',
  clubName: 'Club Deportivo Vallobín',
  status: 'Active',
  trialEndsOn: '2026-12-01',
  paidUntil: '2027-08-01',
  validUntil: '2027-08-01',
  daysLeft: 235,
  contracted: true,
  interval: 'Yearly',
  autoRenew: true,
  nextInterval: null,
  staffSeats: 3,
  nextStaffSeats: null,
  staffLimit: 3,
  staffInUse: 2,
  // Dos equipos: el primero va con la licencia y el filial se paga aparte.
  billedTeams: 1,
  nextBilledTeams: null,
  renewsOn: '2027-08-01',
  renewalPriceCents: 75500,
  teams: [
    { teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', teamCrestUrl: null, squadId: 'sq-a', staffCount: 1 },
    { teamId: TEAM_B, teamName: 'Club Deportivo Vallobín B', teamCrestUrl: null, squadId: 'sq-b', staffCount: 1 },
  ],
  storage,
};

const clubSubscription = {
  holder: 'Club',
  catalog,
  club: {
    license: clubLicense,
    seats: [
      { appointmentId: 's1', teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', coachName: 'Abel Pablo Fernández Menéndez', coachId: 'c1', role: 'HeadCoach', status: 'Active', validFrom: '2026-08-01', validUntil: '2027-06-30' },
      { appointmentId: 's2', teamId: TEAM_B, teamName: 'Club Deportivo Vallobín B', coachName: 'Nel Ayudante', coachId: null, role: 'AssistantCoach', status: 'Pending', validFrom: '2026-08-01', validUntil: '2027-06-30' },
    ],
    highlights: { perPlayer: 10, perStaff: 200, players: 7, staff: 3 },
  },
  coach: null,
};

const coachSubscription = {
  holder: 'Coach',
  catalog,
  club: null,
  coach: {
    clubs: [{
      clubId: 'club',
      clubName: 'Club Deportivo Vallobín',
      status: 'Active',
      validUntil: '2027-08-01',
      daysLeft: 235,
      renews: true,
      teams: [{ teamId: TEAM_A, teamName: 'Club Deportivo Vallobín', teamCrestUrl: null, squadId: 'sq-a', role: 'HeadCoach', validFrom: '2026-08-01', validUntil: '2027-06-30' }],
      storage: [teamA],
    }],
    individual: null,
    highlights: { saved: 12, max: 200, clubName: 'Club Deportivo Vallobín', clubIncluded: null, clubUsed: 12, ownLicense: false, canSave: true },
  },
};

const clubAccount = {
  type: 'Club',
  player: null,
  coach: null,
  club: { id: 'club', name: 'Club Deportivo Vallobín', teams: [], appointments: [], availableFilials: [], verifiedAt: null, socialLinks: null },
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
};

const coachAccount = {
  type: 'Coach',
  player: null,
  coach: { id: 'c1', displayName: 'Abel Pablo', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
};

async function enter(page: Page, account: object, subscription: object) {
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'cuenta@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/licensing/subscription': () => subscription,
  });
  await page.goto('/mi-suscripcion');
  await page.getByLabel('Email').fill('cuenta@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi suscripción', level: 1 })).toBeVisible();
}

const WIDTHS = [280, 375, 768, 1440, 2560];

test.describe('«Mi suscripción»', () => {
  test('el club la abre desde el menú de la cuenta y ve todo; nada se sale y el pie va en su sitio (enlaces centrados, «©» a la derecha y, con sitio, en una fila)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, clubAccount, clubSubscription);

    for (const name of ['Licencia del club', 'Tus licencias', 'Vídeos guardados', 'Jugadas destacadas', 'Equipos y cuerpo técnico']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByText('Nel Ayudante')).toBeVisible();
    // Las cuatro teselas de lo contratado: de los dos equipos solo se paga el de más.
    await expect(page.getByText('El primero va con la licencia y los demás, aparte', { exact: false })).toBeVisible();
    await expect(page.getByText(/^20\s€\/año$/)).toBeVisible();

    await page.getByRole('button', { name: /^Tu cuenta/ }).click();
    await expect(page.getByRole('menuitem', { name: 'Mi suscripción' })).toBeVisible();
    await page.keyboard.press('Escape');

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);

      // Los enlaces, centrados, y el «©» a la derecha, pegado al borde del contenido del pie. Con sitio, en la misma fila
      // y el pie bajo; más estrecho, el «©» debajo de los enlaces.
      const row = page.getByTestId('footer-row');
      const nav = page.getByRole('navigation', { name: 'Pie de página' });
      const box = (await row.boundingBox())!;
      const list = (await nav.getByRole('list').boundingBox())!;
      const legal = (await page.getByText(/^© \d{4}/).boundingBox())!;
      const center = width / 2;
      expect(Math.abs(list.x + list.width / 2 - center), `enlaces del pie centrados a ${width} px`).toBeLessThanOrEqual(2);
      expect(Math.abs(legal.x + legal.width - (box.x + box.width)), `© a la derecha a ${width} px`).toBeLessThanOrEqual(2);
      if (width >= 1280) {
        const middle = legal.y + legal.height / 2;
        expect(middle, `© en la fila de los enlaces a ${width} px`).toBeGreaterThan(list.y);
        expect(middle, `© en la fila de los enlaces a ${width} px`).toBeLessThan(list.y + list.height);
        expect((await page.getByRole('contentinfo').boundingBox())!.height, `pie bajo a ${width} px`).toBeLessThanOrEqual(56);
      } else {
        expect(legal.y, `© debajo de los enlaces a ${width} px`).toBeGreaterThanOrEqual(list.y + list.height);
      }
    }
  });

  test('el técnico ve solo lo suyo, sin lo que paga el club', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, coachAccount, coachSubscription);

    await expect(page.getByText('Te cubre la licencia de')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Vídeos guardados de tu equipo' })).toBeVisible();
    await expect(page.getByText('Club Deportivo Vallobín B')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Abrir la plantilla' })).toBeVisible();
    await expect(page.getByText('12 de 200 guardadas')).toBeVisible();
    await expect(page.getByText('Próximo cobro')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Equipos y cuerpo técnico' })).toHaveCount(0);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
    }
  });
});
