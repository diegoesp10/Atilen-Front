import { expect, type Locator, type Page, test } from '@playwright/test';
import { expectAccessible, expectFingerSized } from './support/accessibility';
import { adminHandlers, presenceOf, signInAsAdmin } from './support/admin';
import { LAYOUT_WIDTHS, pageLayoutIssues, tableLayoutIssues } from './support/layout';
import { mockApi } from './support/mockApi';
import { settled } from './support/pages';

// Los quince apartados de la administración (/jobs), y las ventanas que abren, con datos largos: de 280 a 2560 px nada se sale ni se desplaza de lado,
// ninguna palabra se parte y nada se corta con «…»; y en el móvil todo se pulsa con el dedo.

interface Section {
  name: string;
  /** El apartado de la URL. */
  tab: string;
  /** Lo que se ve cuando ya está cargado. */
  shows: string | RegExp;
  /** Lo que hay que tocar para llegar a lo que se mide. */
  prepare?: (page: Page) => Promise<void>;
}

const choose = (name: string) => (page: Page) => page.getByRole('radio', { name, exact: true }).click();
const press = (name: string | RegExp) => (page: Page) => page.getByRole('button', { name }).first().click();

const SECTIONS: Section[] = [
  { name: 'trabajos y scrapeos', tab: 'jobs', shows: 'Webs externas' },
  { name: 'descargas en directo', tab: 'live', shows: 'Actas pedidas a la federación' },
  { name: 'aciertos de la previa', tab: 'preview', shows: 'Liga a liga' },
  { name: 'gente en sesión', tab: 'presence', shows: 'Maximiliano Fernández-Argüelles Valdediós' },
  { name: 'licencias y cobros', tab: 'licenses', shows: 'Agrupación Deportiva Ribadesella' },
  { name: 'histórico de pases', tab: 'passes', shows: 'PASE-2345-WXYZ' },
  { name: 'transacciones de los pases', tab: 'passes', shows: 'Cobro del saldo a la cuenta del banco', prepare: choose('Transacciones') },
  { name: 'registro de actividad', tab: 'audit', shows: 'Añadir un tipo de lesión' },
  { name: 'vídeos', tab: 'videos', shows: /Bergantiños Club de Fútbol vs/ },
  { name: 'clubes e invitaciones', tab: 'invitations', shows: 'RIBADESELLA-9QXZ' },
  { name: 'moderación', tab: 'moderation', shows: 'a la salida te espero' },
  { name: 'uso de la web', tab: 'analytics', shows: 'Páginas vistas por día' },
  { name: 'cookies', tab: 'cookies', shows: 'tt.box-office.pending-entries' },
  { name: 'tipos de lesión', tab: 'injuries', shows: 'Rotura del ligamento cruzado anterior' },
  { name: 'sitios del cuerpo', tab: 'injuries', shows: 'Esternocleidomastoideo (clavicular)', prepare: choose('Sitios del cuerpo') },
  { name: 'federación', tab: 'federation', shows: '1 de 2 con correo' },
  { name: 'correo', tab: 'email', shows: 'Envío de correo' },
  // Las ventanas y los formularios que abren.
  { name: 'análisis de un vídeo', tab: 'videos', shows: 'Salida de error del analizador', prepare: press(/^Ojeador:/) },
  {
    name: 'invitar a quien pide el piloto',
    tab: 'invitations',
    shows: 'Segunda Asturfútbol · Grupo 2',
    prepare: async (page) => {
      await press('Invitar')(page);
      await page.getByRole('combobox', { name: 'Club' }).first().focus();
    },
  },
  { name: 'editar una cookie', tab: 'cookies', shows: 'Editar tt.box-office.pending-entries', prepare: press('Editar') },
  { name: 'editar un tipo de lesión', tab: 'injuries', shows: 'Editar «Rotura del ligamento cruzado anterior»', prepare: press('Editar') },
  {
    name: 'editar un sitio del cuerpo',
    tab: 'injuries',
    shows: 'Editar «Esternocleidomastoideo (clavicular)»',
    prepare: async (page) => {
      await choose('Sitios del cuerpo')(page);
      await press('Editar')(page);
    },
  },
];

async function open(page: Page, { tab, shows, prepare }: Section) {
  await signInAsAdmin(page);
  const api = await mockApi(page, adminHandlers);
  await page.goto(`/jobs?apartado=${tab}`);
  await prepare?.(page);
  await expect(page.getByText(shows).filter({ visible: true }).first()).toBeVisible({ timeout: 10_000 });
  await settled(page);
  expect(api.unhandled.filter((call) => call.includes('/admin/')), 'llamadas de la administración sin simular').toEqual([]);
}

for (const section of SECTIONS) {
  test.describe(section.name, () => {
    test('de 280 a 2560 px, todo en su sitio y entero', async ({ page }) => {
      await open(page, section);
      for (const width of LAYOUT_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(async () => [...(await pageLayoutIssues(page)), ...(await tableLayoutIssues(page))], { message: `a ${width} px` }).toEqual([]);
      }
    });

    test('con el dedo, todo se pulsa y es accesible', { tag: '@dedo' }, async ({ page }) => {
      await open(page, section);
      await expectFingerSized(page);
      await expectAccessible(page);
    });
  });
}

test('una tabla que no cabe se ve en fichas, con su rótulo y su orden', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, SECTIONS.find((section) => section.tab === 'cookies')!);
  const names = page.getByText(/^tt\./);
  await expect(page.getByRole('columnheader', { name: 'Nombre' })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('columnheader', { name: 'Nombre' })).toBeHidden();
  await expect(page.getByText('Hasta que se manda')).toContainText('Duración: Hasta que se manda');
  await expect(names).toHaveText(['tt.box-office.pending-entries', 'tt.analytics']);

  const column = page.getByRole('combobox', { name: 'Columna por la que se ordena el catálogo' });
  const direction = page.getByRole('button', { name: /darle la vuelta al orden/ });
  await column.click();
  await page.getByRole('option', { name: 'Nombre' }).click();
  await expect(names).toHaveText(['tt.analytics', 'tt.box-office.pending-entries']);
  await page.getByRole('button', { name: 'De la A a la Z: darle la vuelta al orden' }).click();
  await expect(names).toHaveText(['tt.box-office.pending-entries', 'tt.analytics']);

  // El botón del sentido nunca se queda solo en otra línea.
  const middle = (target: Locator) => target.evaluate((el) => { const box = el.getBoundingClientRect(); return box.top + box.height / 2; });
  for (const width of [280, 320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(async () => Math.abs(await middle(column) - await middle(direction)), { message: `a ${width} px` }).toBeLessThan(2);
  }
});

test('la gente en sesión no salta arriba al refrescarse', async ({ page }) => {
  let refreshes = 0;
  // Cada diez segundos llega la lista con otra última señal: la tabla se vuelve a medir y la lista sigue donde estaba.
  await signInAsAdmin(page);
  await mockApi(page, { ...adminHandlers, 'GET /api/admin/presence': () => presenceOf(12, ++refreshes) });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jobs?apartado=presence');

  const list = page.getByRole('table').locator('xpath=ancestor::*[contains(@class, "max-h-")][1]');
  const bottom = await list.evaluate((el) => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
  await expect(page.getByText('hace 2 min').first()).toBeAttached({ timeout: 15_000 });
  expect(await list.evaluate((el) => el.scrollTop)).toBe(bottom);
});
