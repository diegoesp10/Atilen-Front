import { expect, type Locator, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

const TEAM_ID = '33333333-3333-4333-8333-333333333333';

// Un escudo de verdad no es cuadrado: este, más alto que ancho, para ver que la tesela lo enseña entero.
const CREST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100"><path d="M0 0h80v60c0 22-18 34-40 40C18 94 0 82 0 60z" fill="#1d4ed8"/></svg>';

const team = {
  teamId: TEAM_ID,
  teamName: 'CD Vallobín',
  teamShortName: 'VAL',
  teamCrestUrl: `/api/teams/${TEAM_ID}/crest`,
  competitionId: 'comp-1',
  competitionName: 'Tercera Asturfútbol',
  seasonId: 'season-2026',
  seasonLabel: '2026-27',
  seasonEndsOn: '2027-06-30',
  squadId: null,
  activeAppointments: 0,
  activePlayers: 0,
  license: 'Active',
  licenseValidUntil: '2027-06-30',
};

const clubDto = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Club Deportivo Vallobín',
  teams: [team],
  appointments: [] as unknown[],
  availableFilials: [],
  verifiedAt: '2026-11-20T10:00:00Z',
  socialLinks: null,
};

const accountOf = (club: typeof clubDto) => ({ type: 'Club', player: null, coach: null, club, independent: false, verifiedAt: '2026-11-20T10:00:00Z' });

async function openMyClub(page: Page, club: typeof clubDto = clubDto, extra: Parameters<typeof mockApi>[1] = {}) {
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  const account = accountOf(club);
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/clubs/me': () => club,
    ...extra,
  });
  // Después de la API simulada, para que el escudo (una imagen, no JSON) lo atienda esta ruta.
  await page.route(/\/api\/teams\/[^/]+\/crest/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: CREST_SVG }));

  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  expect(rect, 'elemento sin caja').not.toBeNull();
  return { ...rect!, right: rect!.x + rect!.width, bottom: rect!.y + rect!.height, centerY: rect!.y + rect!.height / 2 };
};

test.describe('cabecera de «Mi club»', () => {
  test('el escudo a la izquierda con el nombre a su lado, se ve en grande, su lápiz lleva a Configuración y nada se sale', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMyClub(page);

    const title = page.getByRole('heading', { level: 1, name: 'Club Deportivo Vallobín' });
    const crestButton = page.getByRole('button', { name: 'Ver en grande el escudo de Club Deportivo Vallobín' });
    const editCrest = page.getByRole('link', { name: 'Cambiar el escudo en Configuración' });
    const search = page.getByRole('main').getByRole('button', { name: 'Buscar en Atilen' });
    await expect(title).toBeVisible();
    await expect(crestButton).toBeVisible();
    await expect(editCrest).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión del club' })).toBeVisible();
    await expect.poll(() => crestButton.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    for (const width of [280, 320, 375, 414, 768, 1024, 1366, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);

      const crest = await box(crestButton);
      const name = await box(title);
      expect(name.x, `nombre a la derecha del escudo a ${width} px`).toBeGreaterThan(crest.right);
      expect(name.x - crest.right).toBeLessThanOrEqual(24);
      expect(crest.centerY, `escudo a la altura del nombre a ${width} px`).toBeGreaterThan(name.y);
      // El buscador, al otro lado en pantallas anchas y debajo en el móvil. Entre medias baja de línea cuando el
      // subtítulo, que es largo, no le deja sitio.
      const lookup = await box(search);
      if (width >= 1366) expect(lookup.x, `buscador a la derecha a ${width} px`).toBeGreaterThan(name.right);
      if (width < 640) expect(lookup.y, `buscador debajo a ${width} px`).toBeGreaterThanOrEqual(crest.bottom);
    }

    // Pulsar el escudo lo abre en grande, sin salir de la página; Escape lo cierra y el foco vuelve al escudo.
    await page.setViewportSize({ width: 1440, height: 900 });
    const here = page.url();
    await crestButton.click();
    const viewer = page.getByRole('dialog', { name: 'Escudo de Club Deportivo Vallobín' });
    await expect(viewer).toBeVisible();
    expect(page.url(), 'ampliar no sale de la página').toBe(here);
    const big = await box(viewer.getByRole('img', { name: 'Escudo de Club Deportivo Vallobín' }));
    expect(big.height, 'el escudo, mucho más grande que en la cabecera').toBeGreaterThan(400);
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(crestButton).toBeFocused();

    await editCrest.click();
    await expect(page).toHaveURL(/\/configuracion$/);
  });
});

// Nombramientos por equipo (09-12-2026): el cuerpo técnico bajo el equipo al que pertenece, listo para las categorías
// inferiores; los equipos sin nadie también salen, para nombrarlo desde ahí.
test.describe('nombramientos de «Mi club»', () => {
  const YOUTH_ID = '44444444-4444-4444-8444-444444444444';
  const youth = { ...team, teamId: YOUTH_ID, teamName: 'CD Vallobín Juvenil', teamShortName: 'VAJ', teamCrestUrl: `/api/teams/${YOUTH_ID}/crest`, competitionName: 'Liga Nacional Juvenil' };
  const appointment = (id: string, teamOf: typeof team, coachName: string, status: string) => ({
    id,
    teamId: teamOf.teamId,
    teamName: teamOf.teamName,
    seasonId: 'season-2026',
    seasonLabel: '2026-27',
    coachName,
    email: null,
    role: 'HeadCoach',
    accessCode: status === 'Pending' ? 'K7Q2ZP' : null,
    status,
    coachId: null,
    coachDisplayName: null,
    redeemedAt: null,
    validFrom: '2026-07-01',
    validUntil: '2027-06-30',
    createdAt: `2026-07-0${id}T10:00:00Z`,
  });
  const club = { ...clubDto, teams: [team, youth], appointments: [appointment('1', youth, 'Marta Juvenil', 'Active'), appointment('2', team, 'Pepe Primero', 'Pending')] };

  test('cada técnico bajo su equipo, en el orden del club, y «Nombrar» deja elegido ese equipo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMyClub(page, club);

    const first = page.getByRole('rowgroup', { name: 'Cuerpo técnico de CD Vallobín', exact: true });
    const second = page.getByRole('rowgroup', { name: 'Cuerpo técnico de CD Vallobín Juvenil' });
    await expect(first).toContainText('Pepe Primero');
    await expect(first).toContainText('1 por canjear');
    await expect(first).not.toContainText('Marta Juvenil');
    await expect(second).toContainText('Marta Juvenil');
    await expect(second).toContainText('1 técnico vigente');
    // Cada técnico con su puesto y su equipo, en una etiqueta.
    await expect(second.getByTestId('staff-role-tag')).toContainText('Primer entrenador');
    await expect(second.getByTestId('staff-role-tag')).toContainText('CD Vallobín Juvenil');
    const [firstBox, secondBox] = [await box(first), await box(second)];
    expect(firstBox.y, 'el primer equipo, antes que el juvenil').toBeLessThan(secondBox.y);

    await second.getByRole('button', { name: 'Nombrar' }).click();
    await expect(page.locator('#ap-name')).toBeFocused();
    await expect(page.locator('#ap-team')).toContainText('CD Vallobín Juvenil');

    for (const width of [280, 375, 768, 1366, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
    }
  });

  // En el móvil no caben las columnas de estado y validez: van bajo el técnico, también la fecha mientras se cambia, y la
  // tabla no se desplaza de lado. Desde 768 px vuelven a su columna con lo que ya se había escrito.
  test('en el móvil, estado, código y validez van bajo el técnico y la fecha se cambia ahí', async ({ page }) => {
    await page.setViewportSize({ width: 280, height: 900 });
    await openMyClub(page, club);

    const first = page.getByRole('rowgroup', { name: 'Cuerpo técnico de CD Vallobín', exact: true });
    const pepe = first.getByRole('row').filter({ hasText: 'Pepe Primero' });
    await expect(pepe.getByText('K7Q2ZP').filter({ visible: true })).toBeVisible();
    await expect(pepe.getByText('2026-27').filter({ visible: true })).toBeVisible();

    await pepe.getByRole('button', { name: 'Validez' }).click();
    const date = pepe.getByLabel('Válido hasta').filter({ visible: true });
    await expect(date).toHaveCount(1);
    await date.fill('2027-05-31');
    const scrollable = first.locator('xpath=ancestor::div[contains(@class, "overflow-x-auto")][1]');
    const sideways = await scrollable.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(sideways, 'la tabla de nombramientos se desplaza de lado a 280 px').toBeLessThanOrEqual(1);
    await expect(pepe.getByRole('button', { name: 'Guardar' })).toBeVisible();

    await page.setViewportSize({ width: 768, height: 900 });
    await expect(date).toHaveCount(1);
    await expect(date).toHaveValue('2027-05-31');
  });
});

test.describe('panel del club plegable', () => {
  const YOUTH_ID = '55555555-5555-4555-8555-555555555555';
  const youth = { ...team, teamId: YOUTH_ID, teamName: 'CD Vallobín Juvenil', teamShortName: 'VAJ', teamCrestUrl: `/api/teams/${YOUTH_ID}/crest`, competitionName: 'Liga Nacional Juvenil' };
  const club = { ...clubDto, teams: [team, youth] };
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
  const space = (teamId: string, teamName: string, usedBytes: number) => ({ teamId, teamName, teamCrestUrl: null, packs: 0, limitBytes: 50e9, usedBytes, freeBytes: 50e9 - usedBytes, full: false });
  const spaces = [space(TEAM_ID, 'CD Vallobín', 3.8e9), space(YOUTH_ID, 'CD Vallobín Juvenil', 0)];
  const license = {
    clubId: clubDto.id,
    clubName: clubDto.name,
    status: 'Active',
    trialEndsOn: '2026-11-01',
    paidUntil: '2027-01-08',
    validUntil: '2027-01-08',
    daysLeft: 30,
    contracted: true,
    interval: 'Monthly',
    autoRenew: true,
    nextInterval: null,
    staffSeats: 10,
    nextStaffSeats: null,
    staffLimit: 10,
    staffInUse: 4,
    billedTeams: 1,
    nextBilledTeams: null,
    renewsOn: '2027-01-09',
    renewalPriceCents: 990 + 200 + 10 * 250,
    teams: [],
    storage: { includedGb: 50, packGb: 50, packs: 0, nextPacks: null, limitBytes: 100e9, usedBytes: 3.8e9, freeBytes: 96.2e9, full: false, teams: spaces },
  };

  test('cada tarjeta se pliega con su título y lo recuerda; «Nombrar» abre el formulario plegado; la licencia cuenta los técnicos', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMyClub(page, club, { 'GET /api/licensing/status': () => ({ catalog, licenses: [license] }) });

    // El contador de técnicos: «4/10» y cuántas plazas quedan.
    const seats = page.getByTestId('staff-seats');
    await expect(seats).toContainText('4/10');
    await expect(seats).toContainText('Te quedan 6 plazas');

    // Plegar la licencia: el contenido se va y quedan el estado y el resumen del contador.
    const licenseToggle = page.getByRole('heading', { name: 'Licencia del club' }).getByRole('button');
    await expect(licenseToggle).toHaveAttribute('aria-expanded', 'true');
    await licenseToggle.click();
    await expect(licenseToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(seats).toBeHidden();
    const licenseCard = page.locator('section[aria-labelledby="club-license"]');
    await expect(licenseCard).toContainText('4/10 técnicos');
    await expect(licenseCard).toContainText('Vigente');

    // Cada plantilla se pliega pulsando el nombre de su equipo; sin plantilla aún, plegada deja a mano «Abrir plantilla».
    const squadCard = page.getByRole('article', { name: 'Plantilla de CD Vallobín', exact: true });
    await squadCard.getByRole('heading', { name: 'CD Vallobín' }).getByRole('button').click();
    await expect(squadCard.getByText('Todavía no tiene plantilla esta temporada')).toBeHidden();
    await expect(squadCard.getByRole('button', { name: 'Abrir plantilla' })).toBeVisible();
    const formToggle = page.getByRole('heading', { name: 'Nombrar a un técnico', exact: true }).getByRole('button');
    await formToggle.click();
    await expect(formToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#ap-name')).toBeHidden();

    // Al recargar, sigue como estaba.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Licencia del club' }).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('heading', { name: 'Nombrar a un técnico', exact: true }).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('heading', { name: 'Gestión del club' }).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('article', { name: 'Plantilla de CD Vallobín', exact: true }).getByRole('heading').getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('article', { name: 'Plantilla de CD Vallobín Juvenil' }).getByRole('heading').getByRole('button')).toHaveAttribute('aria-expanded', 'true');

    // «Nombrar» en el equipo abre el formulario plegado y deja el foco en el nombre.
    await page.getByRole('rowgroup', { name: 'Cuerpo técnico de CD Vallobín Juvenil' }).getByRole('button', { name: 'Nombrar' }).click();
    await expect(page.getByRole('heading', { name: 'Nombrar a un técnico', exact: true }).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#ap-name')).toBeFocused();

    // Plegado o no, nada se sale de 280 a 2560 px.
    for (const width of [280, 375, 768, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
    }
  });
});
