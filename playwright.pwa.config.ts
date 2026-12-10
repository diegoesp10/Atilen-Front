import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// `pnpm pwa:assets`: saca de nuevo los iconos de los accesos directos y las capturas del manifiesto
// (e2e/pwa-assets/assets.pwa.ts) con la web compilada y la API simulada, como los tests de punta a punta.
export default defineConfig({
  ...base,
  testDir: 'e2e/pwa-assets',
  testMatch: /\.pwa\.ts$/,
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'capturas', use: { browserName: 'chromium' } }],
});
