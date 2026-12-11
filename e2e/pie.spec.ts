import { expect, test } from '@playwright/test';
import { mockApi } from './support/mockApi';
import { PUBLIC_HANDLERS, settled } from './support/pages';

// El pie es lo último que se ve: el césped del fondo es fijo y asomaría por debajo si la página pasara del pie. Ni sobra
// altura por debajo (con poco contenido, el pie queda abajo del todo) ni la página rebota al llegar al final.
const PAGES = [
  { path: '/esto-no-existe', name: 'una página corta' },
  { path: '/privacidad', name: 'una página larga' },
] as const;

const WIDTHS = [280, 375, 768, 1280, 2560];

test.describe('pie', () => {
  for (const { path, name } of PAGES) {
    test(`en ${name}, el desplazamiento acaba en el pie, sin rebote, de 280 a 2560 px`, async ({ page }) => {
      await mockApi(page, PUBLIC_HANDLERS);
      await page.goto(path);
      await settled(page);

      const overscroll = await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY);
      expect(overscroll, 'la página no rebota arriba ni abajo').toBe('none');

      const footer = page.getByRole('contentinfo');
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        // Hasta el final: con el dedo, el desplazamiento llega en otro fotograma y la página puede cambiar de alto al
        // cambiar de anchura (la barra de abajo aparece un fotograma después y alarga el pie lo que mide), así que se
        // insiste hasta que no queda nada por bajar y el pie toca el borde.
        await expect
          .poll(
            () =>
              footer.evaluate((el) => {
                const root = document.documentElement;
                window.scrollTo({ top: root.scrollHeight, behavior: 'instant' });
                const rest = Math.round(root.scrollHeight - root.clientHeight - window.scrollY);
                const gap = Math.round(Math.abs(el.getBoundingClientRect().bottom - root.clientHeight));
                return rest <= 0 && gap <= 1 ? 'pegado' : `${rest} px por bajar y ${gap} px entre el pie y el borde`;
              }),
            { message: `pie pegado abajo, sin nada debajo, a ${width} px` },
          )
          .toBe('pegado');
      }
    });
  }
});
