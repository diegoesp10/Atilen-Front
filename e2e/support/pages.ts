import { expect, type Page } from '@playwright/test';

/** Las páginas que se abren sin cuenta: las que ve cualquiera y encuentra un buscador. */
export const PUBLIC_PAGES = [
  { path: '/', name: 'la portada' },
  { path: '/login', name: 'entrar' },
  { path: '/registro', name: 'darse de alta' },
  { path: '/piloto', name: 'pedir el piloto' },
  { path: '/licencias', name: 'los precios' },
  { path: '/privacidad', name: 'la privacidad' },
  { path: '/equipos', name: 'los equipos' },
  { path: '/liga', name: 'la liga' },
  { path: '/arbitros', name: 'los árbitros' },
  { path: '/esto-no-existe', name: 'una página que no existe' },
] as const;

/** Lo que piden las páginas públicas además de lo de todas (baseHandlers): el catálogo de precios de «Licencias». */
export const PUBLIC_HANDLERS = {
  'GET /api/licensing/plans': () => ({
    club: { monthlyPriceCents: 990, yearlyPriceCents: 9900 },
    staffSeat: { monthlyPriceCents: 0, yearlyPriceCents: 0 },
    team: { monthlyPriceCents: 200, yearlyPriceCents: 2000 },
    currency: 'EUR',
    trialDays: 30,
    trialStaffSeats: 3,
    maxStaffSeats: 40,
    renewalGraceDays: 7,
    provider: 'stripe',
    individualPlayer: { monthlyPriceCents: 490, yearlyPriceCents: 4900 },
    individualCoach: { monthlyPriceCents: 990, yearlyPriceCents: 9900 },
    storagePack: { monthlyPriceCents: 150, yearlyPriceCents: 1500 },
    includedStorageGb: 50,
    storagePackGb: 50,
    maxStoragePacks: 40,
    highlightsPerPlayer: 10,
    highlightsPerAccount: 200,
    includedTeams: 1,
  }),
};

/**
 * La página ya está quieta: sin la raya de carga de arriba, sin esqueletos esperando datos y sin nada a medio aparecer
 * (un contraste medido a mitad de un fundido no es el de verdad). Las animaciones sin fin, como la de un spinner, no
 * cuentan.
 */
export async function settled(page: Page) {
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('.loading-bar')).toHaveCount(0);
  await expect(page.locator('.skeleton')).toHaveCount(0);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity),
  );
}
