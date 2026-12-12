import { defineConfig, devices } from '@playwright/test';

// Pruebas de punta a punta: la web compilada (vite build) en un navegador de verdad, con la API simulada en cada test
// (e2e/support/mockApi.ts). La web se construye con `--mode e2e` (.env.e2e): llama a api.e2e.test y media.e2e.test, que no
// existen, así que nada sale a una API de verdad aunque haya una arrancada en el equipo.
const PORT = 4173;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]] : 'list',
  use: {
    baseURL,
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    // El service worker de la app atiende sus propias peticiones y el test no las vería: fuera.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Para usar un Chromium ya instalado (PW_CHROMIUM_PATH) en vez del que descarga `playwright install`.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    // Lo que se mide con el dedo (@dedo) solo tiene sentido en el móvil.
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] }, grepInvert: /@dedo/ },
    // En el móvil: la taquilla de la puerta y el acta interna en el campo, que se usan con el móvil en la mano, y la
    // accesibilidad (la zona táctil de lo que se pulsa y el contraste con la maquetación estrecha), y las gráficas y el
    // calendario a 360 px, las páginas que se abren con un enlace o un código, la administración y que el pie sea lo último
    // que se ve.
    { name: 'movil', use: { ...devices['Pixel 7'] }, testMatch: /taquilla|accesibilidad|acta-sin-cobertura|estrecho|enlaces-con-codigo|administracion|pie\.spec/ },
  ],
  // Sin E2E_BASE_URL, construye la web y la sirve con vite preview (en local reutiliza la que ya esté arrancada).
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm exec vite build --mode e2e --outDir dist-e2e && pnpm exec vite preview --mode e2e --outDir dist-e2e --port ${PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
