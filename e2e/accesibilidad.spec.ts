import { type Page, test } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { fakeJwt, mockApi } from './support/mockApi';
import { PUBLIC_HANDLERS, PUBLIC_PAGES, settled } from './support/pages';

// Accesibilidad comprobada en el navegador, en las páginas públicas y en el panel de un club:
// - WCAG 2.2 AA con axe en los dos temas, porque el contraste de cada uno es distinto (en el ordenador y en el móvil);
// - con el dedo, nada que se pulse por debajo de 44 × 44 px de zona táctil (etiqueta @dedo: solo en el proyecto «movil»).

const THEMES = ['dark', 'light'] as const;

const club = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Club Deportivo Vallobín',
  teams: [{
    teamId: '33333333-3333-4333-8333-333333333333', teamName: 'CD Vallobín', teamShortName: 'VAL', teamCrestUrl: null,
    competitionId: 'comp-1', competitionName: 'Tercera Asturfútbol', seasonId: 'season-2026', seasonLabel: '2026-27',
    seasonEndsOn: '2027-06-30', squadId: null, activeAppointments: 0, activePlayers: 0, license: 'Active', licenseValidUntil: '2027-06-30',
  }],
  appointments: [],
  availableFilials: [],
  verifiedAt: '2026-11-20T10:00:00Z',
  socialLinks: null,
};
const account = { type: 'Club', player: null, coach: null, club, independent: false, verifiedAt: '2026-11-20T10:00:00Z' };

/** El tema se guarda antes de abrir la página, como si se hubiera elegido con el sol o la luna de la cabecera. */
async function useTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.addInitScript((value) => localStorage.setItem('tt.theme', value), theme);
}

async function openPublic(page: Page, path: string) {
  await mockApi(page, PUBLIC_HANDLERS);
  await page.goto(path);
  await settled(page);
}

async function openClubPanel(page: Page) {
  const token = fakeJwt({ email: 'secretaria@vallobin.es' });
  await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    'GET /api/clubs/me': () => club,
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('secretaria@vallobin.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await settled(page);
}

const PAGES = [
  ...PUBLIC_PAGES.map(({ path, name }) => ({ name, open: (page: Page) => openPublic(page, path) })),
  { name: 'el panel del club', open: openClubPanel },
];

for (const { name, open } of PAGES) {
  test.describe(name, () => {
    for (const theme of THEMES) {
      test(`WCAG 2.2 AA en el tema ${theme === 'dark' ? 'oscuro' : 'claro'}`, async ({ page }) => {
        await useTheme(page, theme);
        await open(page);
        await expectAccessible(page);
      });
    }

    test('todo se pulsa con el dedo', { tag: '@dedo' }, async ({ page }) => {
      await open(page);
      await expectFingerSized(page);
    });
  });
}
