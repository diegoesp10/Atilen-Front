import { expect, test } from '@playwright/test';
import { LighthouseBrowser } from './support/lighthouse';
import { mockApi } from './support/mockApi';
import { PUBLIC_HANDLERS, PUBLIC_PAGES, settled } from './support/pages';

// Lighthouse en las páginas públicas (las que encuentra un buscador): accesibilidad, buenas prácticas y SEO, todas sin
// nada que falle. Va aparte de las pruebas de accesibilidad con axe porque abre su propio Chromium (con el puerto de
// depuración por el que entra Lighthouse).

let lighthouse: LighthouseBrowser;

test.beforeAll(async ({}, testInfo) => {
  lighthouse = await LighthouseBrowser.launch(testInfo.parallelIndex);
});

test.afterAll(async () => {
  await lighthouse?.close();
});

for (const { path, name } of PUBLIC_PAGES) {
  test(`Lighthouse: ${name}`, async ({}, testInfo) => {
    test.setTimeout(90_000);
    const context = await lighthouse.browser.newContext({ baseURL: testInfo.project.use.baseURL, locale: 'es-ES', serviceWorkers: 'block' });
    const page = await context.newPage();
    await mockApi(page, PUBLIC_HANDLERS);
    await page.goto(path);
    await settled(page);

    const report = await lighthouse.audit(page);
    await context.close();

    expect(report.failing, 'lo que no pasa en Lighthouse').toEqual([]);
    expect(report.scores).toEqual({ accessibility: 1, 'best-practices': 1, seo: 1 });
  });
}
