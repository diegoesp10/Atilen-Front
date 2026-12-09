import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './support/mockApi';

// Publicando una versión nueva (09-12-2026): mientras dura, toda ruta lleva a «Atilen se está actualizando», que no es la
// página de error; cuenta lo que falta y, al acabar, recarga en la página a la que se iba. En el servidor lo encienden los
// scripts de despliegue (docker/atilen-status.sh); aquí se simulan /app-status.json y el 503 marcado de la API.

const updatingStatus = () => ({ status: 'updating', since: new Date().toISOString(), retryAfterSeconds: 180 });

/** /app-status.json de la web: actualizando mientras `state.updating`; la primera pregunta puede no llegar. */
async function mockStatus(page: Page, state: { updating: boolean; dropFirst?: boolean }) {
  let asked = 0;
  await page.route('**/app-status.json', async (route) => {
    if (state.dropFirst && asked++ === 0) return route.abort('connectionreset');
    return route.fulfill({
      contentType: 'application/json',
      headers: { 'Cache-Control': 'no-store' },
      body: JSON.stringify(state.updating ? updatingStatus() : { status: 'live' }),
    });
  });
}

test.describe('publicando una versión nueva', () => {
  test('abrir cualquier página lleva a «Actualizando», distinta de la de error, y al acabar vuelve a la que se iba', async ({ page }) => {
    await mockApi(page);
    const state = { updating: true };
    await mockStatus(page, state);

    await page.goto('/fuentes-de-datos');

    await expect(page).toHaveURL(/\/actualizando\?volver=(\/|%2F)fuentes-de-datos$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Atilen se está actualizando' })).toBeVisible();
    await expect(page.getByText(/Vuelve a intentarlo en [23]:\d\d/)).toBeVisible();
    await expect(page.getByRole('img', { name: /Cambio en curso: unos 3 minutos/ })).toBeVisible();
    await expect(page.getByText(/Error \d{3}/)).toHaveCount(0);

    state.updating = false;
    await page.getByRole('button', { name: 'Probar ahora' }).click();

    await expect(page).toHaveURL(/\/fuentes-de-datos$/);
  });

  test('aunque la primera pregunta a la web no llegue, el 503 marcado de la API lleva allí', async ({ page }) => {
    await mockApi(page);
    await mockStatus(page, { updating: true, dropFirst: true });
    // Después de mockApi: la ruta registrada la última es la que responde.
    await page.route(/^https?:\/\/api\.e2e\.test\/api\/seasons$/, (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'X-Atilen-Status',
          'X-Atilen-Status': 'updating',
          'Retry-After': '60',
        },
        body: JSON.stringify({ status: 503, code: 'app.updating' }),
      }),
    );

    await page.goto('/');

    await expect(page).toHaveURL(/\/actualizando$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Atilen se está actualizando' })).toBeVisible();
  });
});
