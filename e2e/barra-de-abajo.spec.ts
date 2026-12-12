import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';
import { PUBLIC_HANDLERS, settled } from './support/pages';

// En el móvil y la tablet los apartados principales van abajo, como en las apps: cuatro con su icono y «Más», que sube
// una hoja con el resto, la temporada y la cuenta. En el escritorio, el menú sigue en la cabecera.

const squadId = '55555555-5555-4555-8555-555555555555';
const teamId = '33333333-3333-4333-8333-333333333333';
const competitionId = '44444444-4444-4444-8444-444444444444';

const club = {
  id: '22222222-2222-4222-8222-222222222222', name: 'Club Deportivo Vallobín', appointments: [], availableFilials: [], verifiedAt: '2026-11-20T10:00:00Z', socialLinks: null,
  teams: [{
    teamId, teamName: 'Club Deportivo Vallobín', teamShortName: 'VAL', teamCrestUrl: null, competitionId, competitionName: 'Tercera Asturfútbol · Grupo 1',
    seasonId: 'season-2026', seasonLabel: '2026-27', seasonEndsOn: '2027-06-30', squadId, activeAppointments: 1, activePlayers: 20, license: 'Active', licenseValidUntil: '2027-06-30',
  }],
};

const ACCOUNTS = {
  club: { type: 'Club', player: null, coach: null, club, independent: false, verifiedAt: '2026-11-20T10:00:00Z' },
  player: {
    type: 'Player', coach: null, club: null, independent: false, verifiedAt: '2026-11-01T10:00:00Z',
    player: {
      id: '11111111-1111-4111-8111-111111111111', displayName: 'Marcos Díaz', position: 'Forward', birthDate: null, photoUrl: null, publicProfile: false,
      squad: {
        squadId, squadPlayerId: '66666666-6666-4666-8666-666666666666', teamId, teamName: 'Club Deportivo Vallobín', teamShortName: 'VAL', teamCrestUrl: null,
        competitionId, competitionName: 'Tercera Asturfútbol · Grupo 1', competitionLevel: 'Regional', seasonId: 'season-2026', seasonLabel: '2026-27',
        shirtNumber: 9, visibility: 'Private', rosterEntryId: null,
      },
    },
  },
} as const;

/** Entra con la cuenta y deja abierta la liga (una página que pide poco). */
async function enter(page: Page, kind: keyof typeof ACCOUNTS) {
  const account = ACCOUNTS[kind];
  await mockApi(page, {
    ...PUBLIC_HANDLERS,
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'cuenta@vallobin.es' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/clubs/me': () => club,
  });
  await page.goto('/login?redirect=/liga');
  await page.getByLabel('Email').fill('cuenta@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/liga');
  await settled(page);
}

const tabBar = (page: Page) => page.getByTestId('tab-bar');
const more = (page: Page) => tabBar(page).getByRole('button', { name: 'Más' });
const sheet = (page: Page) => page.locator('#tab-bar-more');

/** Lo que se lee en cada hueco de la barra, en orden. */
const tabTexts = (page: Page) => tabBar(page).locator('li').allInnerTexts().then((texts) => texts.map((text) => text.trim()));

/**
 * Lo que está mal en la barra y su alrededor: la página que se desplaza de lado, un rótulo que no cabe en su hueco, un
 * hueco de menos de 44 px o el pie (su última línea) tapado por la barra con la página al final.
 */
async function layoutIssues(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  return page.evaluate(() => {
    const issues: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) issues.push(`la página se sale ${root.scrollWidth - root.clientWidth}px`);
    const bar = document.querySelector<HTMLElement>('[data-testid="tab-bar"]');
    if (!bar) return issues;
    for (const item of Array.from(bar.querySelectorAll<HTMLElement>('a, button'))) {
      const box = item.getBoundingClientRect();
      if (box.width < 44 || box.height < 44) issues.push(`hueco pequeño: ${item.innerText.trim()} (${Math.round(box.width)}×${Math.round(box.height)})`);
      const label = item.querySelector<HTMLElement>('.tab-label');
      if (label && label.getBoundingClientRect().width > box.width + 0.5) issues.push(`rótulo que no cabe: ${label.innerText}`);
    }
    const footerText = Array.from(document.querySelectorAll<HTMLElement>('footer a, footer button, footer p')).at(-1);
    if (footerText && footerText.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 0.5) issues.push('la barra tapa el pie');
    return issues;
  });
}

/**
 * Lo que se pisa o se sale en la cabecera: la marca (su dibujo y su nombre), el buscador y la campanita. Se miran los
 * textos y dibujos de verdad, no sus cajas: un nombre puede salirse de la suya y quedar debajo de lo de al lado.
 */
async function headerIssues(page: Page) {
  return page.getByRole('banner').evaluate((header) => {
    const seen = Array.from(header.querySelectorAll<HTMLElement>('a[aria-label="Atilen: inicio"] > *, button, a.btn-ghost, a.btn-primary'))
      .map((el) => ({ name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim() || el.tagName, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 1 && box.height > 1)
      .sort((a, b) => a.box.left - b.box.left);
    const issues = seen.length < 3 ? [`solo se ven ${seen.length} piezas`] : [];
    seen.forEach(({ name, box }, i) => {
      if (box.left < 0 || box.right > document.documentElement.clientWidth + 0.5) issues.push(`se sale: ${name}`);
      const next = seen[i + 1];
      if (next && box.right > next.box.left + 0.5) issues.push(`${next.name} pisa ${name} (${Math.round(box.right - next.box.left)}px)`);
    });
    return issues;
  });
}

test.describe('barra de abajo', () => {
  test('en el móvil, el club lleva abajo su club, la agenda, los pases y la taquilla, y el resto en «Más»', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await enter(page, 'club');

    await expect(page.getByRole('banner').getByRole('navigation', { name: 'Principal' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Tu cuenta/ })).toBeHidden();
    expect(await tabTexts(page)).toEqual(['Mi club', 'Agenda', 'Pases', 'Taquilla', 'Más']);
    await expect(tabBar(page).locator('svg')).toHaveCount(5);

    // «Más»: lo que no cabe, la temporada y la cuenta. La liga, abierta, va marcada dentro.
    await more(page).click();
    await expect(more(page)).toHaveAttribute('aria-expanded', 'true');
    const links = sheet(page).getByRole('navigation', { name: 'Más apartados' }).getByRole('link');
    await expect(links).toHaveText(['Equipos', 'Liga', 'Árbitros']);
    await expect(links.filter({ hasText: 'Liga' })).toHaveAttribute('aria-current', 'page');
    await expect(sheet(page).getByRole('radiogroup', { name: 'Temporada' })).toBeVisible();
    await expect(sheet(page).getByText('cuenta@vallobin.es')).toBeVisible();
    await expect(sheet(page).getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();

    // Elegir navega y la cierra; Escape también, con el foco de vuelta en «Más».
    await links.filter({ hasText: 'Árbitros' }).click();
    await expect(page).toHaveURL(/\/arbitros$/);
    await expect(sheet(page)).toHaveCount(0);
    await more(page).click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await expect(more(page)).toBeFocused();

    // Un apartado de la barra: marcado al abrirlo.
    await tabBar(page).getByRole('link', { name: 'Mi club' }).click();
    await expect(tabBar(page).getByRole('link', { name: 'Mi club' })).toHaveAttribute('aria-current', 'page');
  });

  test('el jugador con equipo: su panel, su plantilla, los partidos y la agenda', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await enter(page, 'player');
    expect(await tabTexts(page)).toEqual(['Mi panel', 'Plantilla', 'Partidos', 'Agenda', 'Más']);
    await expect(tabBar(page).getByRole('link', { name: 'Mi plantilla' })).toBeVisible();

    await more(page).click();
    await expect(sheet(page).getByRole('navigation', { name: 'Más apartados' }).getByRole('link')).toHaveText([
      'Mis jugadas', 'Seguimiento', 'Mis pases', 'Equipos', 'Liga', 'Árbitros',
    ]);
  });

  test('sin sesión: inicio y lo público abajo; «Entrar» siempre arriba y «Darme de alta» en «Más» si no cabe', async ({ page }) => {
    await mockApi(page, PUBLIC_HANDLERS);
    await page.setViewportSize({ width: 414, height: 800 });
    await page.goto('/liga');
    await settled(page);

    expect(await tabTexts(page)).toEqual(['Inicio', 'Equipos', 'Liga', 'Árbitros', 'Más']);
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Darme de alta' })).toBeVisible();
    await more(page).click();
    await expect(sheet(page).getByRole('link', { name: 'Configuración' })).toBeVisible();
    await expect(sheet(page).getByRole('button', { name: /^Tema/ })).toBeVisible();
    await expect(sheet(page).getByRole('link', { name: 'Darme de alta' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 280, height: 700 });
    await expect(header.getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Darme de alta' })).toBeHidden();
    await more(page).click();
    await expect(sheet(page).getByRole('link', { name: 'Darme de alta' })).toBeVisible();
  });

  test('en el escritorio no hay barra: el menú va en la cabecera', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, 'club');
    await expect(tabBar(page)).toHaveCount(0);
    await expect(page.getByRole('banner').getByRole('navigation', { name: 'Principal' }).getByRole('link')).toHaveText([
      'Mi club', 'Agenda', 'Pases', 'Taquilla', 'Equipos', 'Liga', 'Árbitros',
    ]);
    await expect(page.getByRole('button', { name: /^Tu cuenta/ })).toBeVisible();
  });

  test('en un portátil donde el menú no cabe, los apartados bajan pero la cuenta y la temporada siguen arriba', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await enter(page, 'player');
    await expect(tabBar(page)).toBeVisible();
    await expect(page.getByRole('banner').getByRole('navigation', { name: 'Principal' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Tu cuenta/ })).toBeVisible();

    await more(page).click();
    await expect(sheet(page).getByRole('link')).toHaveText(['Mis jugadas', 'Seguimiento', 'Mis pases', 'Equipos', 'Liga', 'Árbitros']);
    await expect(sheet(page).getByRole('radiogroup', { name: 'Temporada' })).toHaveCount(0);
    await expect(sheet(page).getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0);
  });

  test('nada se sale ni queda tapado, del móvil más estrecho a la tablet en horizontal', async ({ page }) => {
    await enter(page, 'player');
    for (const width of [280, 320, 360, 375, 414, 640, 768, 1023]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(tabBar(page), `barra a ${width} px`).toBeVisible();
      // La barra mide en el fotograma siguiente y entonces el pie crece lo que ella: se insiste hasta que se asienta.
      await expect.poll(() => layoutIssues(page), { message: `a ${width} px` }).toEqual([]);
    }
    // Los diez apartados del jugador no caben arriba hasta una pantalla ancha: antes sigue la barra.
    await page.setViewportSize({ width: 1920, height: 900 });
    await expect(tabBar(page)).toHaveCount(0);
  });
});

test.describe('barra de abajo con el dedo', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('en una tablet en horizontal también va abajo', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    await enter(page, 'club');
    expect(await tabTexts(page)).toEqual(['Mi club', 'Agenda', 'Pases', 'Taquilla', 'Más']);
    await expect.poll(() => layoutIssues(page)).toEqual([]);
  });

  // Con el dedo la marca tiene un ancho mínimo (la zona táctil), que engañaba a la rejilla de la cabecera: a 402 px, el
  // ancho de un iPhone, el buscador tapaba «ATILEN» (12-12-2026).
  test('arriba, la marca, el buscador y la campanita nunca se pisan', async ({ page }) => {
    await page.setViewportSize({ width: 402, height: 874 });
    await enter(page, 'club');
    const header = page.getByRole('banner');
    for (const width of [280, 320, 360, 375, 390, 402, 414, 430, 480, 600, 768, 834, 1024, 1180, 1366]) {
      await page.setViewportSize({ width, height: 874 });
      await expect.poll(() => headerIssues(page), { message: `cabecera a ${width} px` }).toEqual([]);
      await expect(header.getByRole('button', { name: /^Buscar/ }), `buscador a ${width} px`).toBeVisible();
    }
    // A 402 px caben el nombre entero y el buscador, que se abre.
    await page.setViewportSize({ width: 402, height: 874 });
    await expect(header.getByText('Atilen', { exact: true })).toBeVisible();
    await header.getByRole('button', { name: /^Buscar/ }).click();
    await expect(page.getByRole('dialog', { name: 'Buscar en Atilen' }).getByRole('textbox', { name: 'Buscar' })).toBeFocused();
  });

  test('mientras se escribe se aparta para dejar sitio al teclado', async ({ page }) => {
    await mockApi(page, PUBLIC_HANDLERS);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/login');
    await settled(page);
    await expect(tabBar(page)).toBeVisible();
    await page.getByLabel('Email').focus();
    await expect(tabBar(page)).toBeHidden();
    await page.getByLabel('Email').blur();
    await expect(tabBar(page)).toBeVisible();
  });
});
