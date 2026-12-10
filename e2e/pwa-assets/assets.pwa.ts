import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { faBell, faCalendarDays, faRankingStar, faTicket, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { expect, test, type Page } from '@playwright/test';
import { mockApi } from '../support/mockApi';

/**
 * Los iconos de los accesos directos y las capturas del manifiesto (public/manifest.webmanifest), hechos con la propia
 * web y la API simulada, sin datos de nadie: `pnpm pwa:assets` los vuelve a sacar cuando cambia lo que enseñan. Las
 * capturas las usa Chrome en la ventana de instalar (una estrecha para el móvil y una ancha para el ordenador); sus
 * medidas tienen que ser las que dice el manifiesto (lo comprueba src/__tests__/manifest.spec.ts).
 */

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

// Los colores del tema oscuro (src/style.css): el fondo de la app y del manifiesto, y el dorado del logotipo.
const CANVAS = '#0a1120';
const GOLD = '#f5b53f';

const SHORTCUT_ICONS: Record<string, IconDefinition> = {
  agenda: faCalendarDays,
  avisos: faBell,
  taquilla: faTicket,
  liga: faRankingStar,
};

/** Un glifo de Font Awesome en dorado, centrado en la zona segura (el 60 % del centro) de un cuadrado del color de la app. */
function shortcutSvg(icon: IconDefinition, size: number) {
  const [width, height, , , path] = icon.icon;
  const box = size * 0.5;
  const scale = box / Math.max(width, height);
  const x = (size - width * scale) / 2;
  const y = (size - height * scale) / 2;
  const d = Array.isArray(path) ? path.join(' ') : path;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${CANVAS}"/>
    <path transform="translate(${x} ${y}) scale(${scale})" fill="${GOLD}" d="${d}"/>
  </svg>`;
}

/** Ancho y alto de un PNG, de su cabecera (IHDR): lo que tiene que declarar el manifiesto. */
const pngSize = (png: Buffer) => `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;

async function saveScreenshot(page: Page, file: string) {
  const path = resolve(PUBLIC, file);
  mkdirSync(dirname(path), { recursive: true });
  // Sin la raya de carga de arriba, que se queda un momento tras la última respuesta.
  await expect(page.locator('.loading-bar')).toHaveCount(0);
  return page.screenshot({ path, animations: 'disabled', caret: 'hide' });
}

test.describe('iconos de los accesos directos', () => {
  for (const [name, icon] of Object.entries(SHORTCUT_ICONS)) {
    test(name, async ({ page }) => {
      const size = 96;
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<body style="margin:0">${shortcutSvg(icon, size)}</body>`);
      const path = resolve(PUBLIC, `icons/shortcut-${name}.png`);
      expect(pngSize(await page.locator('svg').screenshot({ path }))).toBe(`${size}x${size}`);
    });
  }
});

/** La taquilla de la puerta a media entrada: lo que más se usa con el móvil en la mano. */
async function openBoxOffice(page: Page) {
  const team = (id: string, name: string, shortName: string) => ({ id, name, shortName, crestUrl: null });
  const tickets = [
    { id: 'general', name: 'General', priceCents: 500, count: 143, amountCents: 71_500, mine: 88 },
    { id: 'socio', name: 'Socio', priceCents: 200, count: 61, amountCents: 12_200, mine: 40 },
    { id: 'jubilado', name: 'Jubilado', priceCents: 300, count: 27, amountCents: 8_100, mine: 15 },
  ];
  const state = {
    matchId: '22222222-2222-4222-8222-222222222222',
    teamName: 'CD Atilen',
    match: {
      id: '22222222-2222-4222-8222-222222222222', seasonId: 'season-2026', matchday: 13, kickoffAt: new Date().toISOString(), status: 'Scheduled',
      homeTeam: team('33333333-3333-4333-8333-333333333333', 'CD Atilen', 'ATI'), awayTeam: team('44444444-4444-4444-8444-444444444444', 'UD Ejemplo', 'EJE'),
      homeGoals: null, awayGoals: null, venue: 'Campo Municipal',
    },
    currency: 'EUR', status: 'Open', canOpen: false, byDoor: true, openedAt: new Date().toISOString(), closedAt: null,
    tickets,
    freeEntries: 12, freeEntriesMine: 5,
    people: 243, revenueCents: 91_800, peopleMine: 148, revenueMineCents: 56_500, otherDevices: 1,
    stamp: 'stamp-243', doorToken: null, doorLinkLastDay: null, own: null,
  };
  await mockApi(page, {
    'GET /api/box-office/:token': () => state,
    'GET /api/box-office/:token/stamp': () => ({ stamp: state.stamp }),
  });
  await page.goto('/taquilla/PUERTA-1');
  await expect(page.getByRole('button', { name: /General/ }).first()).toBeVisible();
}

// A doble densidad, como se ven en un móvil o un portátil de ahora: 780 × 1688 y 2560 × 1600 px.
test.describe('captura estrecha', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  test('la taquilla en el móvil', async ({ page }) => {
    await openBoxOffice(page);
    expect(pngSize(await saveScreenshot(page, 'screenshots/taquilla-movil.png'))).toBe('780x1688');
  });
});

test.describe('captura ancha', () => {
  test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

  test('la taquilla en el ordenador', async ({ page }) => {
    await openBoxOffice(page);
    expect(pngSize(await saveScreenshot(page, 'screenshots/taquilla-escritorio.png'))).toBe('2560x1600');
  });
});
