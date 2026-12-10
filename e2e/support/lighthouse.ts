import { chromium, type Browser, type Page } from '@playwright/test';
import { snapshot } from 'lighthouse';
import puppeteer, { type Browser as PuppeteerBrowser } from 'puppeteer-core';

/**
 * Lighthouse sobre una página que ha preparado Playwright (con la API simulada y ya cargada), en modo instantánea: revisa
 * lo que hay en pantalla sin volver a navegar, así que las peticiones simuladas siguen valiendo. Playwright y Lighthouse
 * comparten un Chromium abierto con el puerto de depuración: Playwright lo maneja y Lighthouse entra por ese puerto (con
 * puppeteer-core, que es lo que entiende).
 *
 * El rendimiento no se mide aquí: con una API simulada y una máquina de la CI, la cifra no diría nada.
 */

export const LIGHTHOUSE_CATEGORIES = ['accessibility', 'best-practices', 'seo'] as const;
export type LighthouseCategory = (typeof LIGHTHOUSE_CATEGORIES)[number];

export interface LighthouseFinding {
  category: LighthouseCategory;
  audit: string;
  title: string;
  score: number | null;
}

export interface LighthouseReport {
  scores: Record<LighthouseCategory, number>;
  /** Lo que no pasa (puntúa menos de 1) en cada categoría, para ver en el fallo qué hay que arreglar. */
  failing: LighthouseFinding[];
}

export class LighthouseBrowser {
  readonly browser: Browser;
  private readonly inspector: PuppeteerBrowser;

  private constructor(browser: Browser, inspector: PuppeteerBrowser) {
    this.browser = browser;
    this.inspector = inspector;
  }

  /** Un puerto por proceso de Playwright (parallelIndex), para que dos trabajadores no se crucen. */
  static async launch(parallelIndex: number) {
    const port = 9300 + parallelIndex;
    const browser = await chromium.launch({
      args: [`--remote-debugging-port=${port}`],
      // El mismo Chromium que el resto de pruebas (PW_CHROMIUM_PATH, en local) o el que instala Playwright.
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
    });
    const inspector = await puppeteer.connect({ browserURL: `http://127.0.0.1:${port}`, defaultViewport: null });
    return new LighthouseBrowser(browser, inspector);
  }

  async close() {
    await this.inspector.disconnect();
    await this.browser.close();
  }

  /** La pestaña de Playwright vista desde puppeteer: la misma, por su dirección. */
  private async sameTab(page: Page) {
    const url = page.url();
    for (const context of this.inspector.browserContexts()) {
      for (const candidate of await context.pages()) if (candidate.url() === url) return candidate;
    }
    throw new Error(`Lighthouse no encuentra la pestaña de ${url}`);
  }

  async audit(page: Page): Promise<LighthouseReport> {
    const result = await snapshot(await this.sameTab(page), {
      config: {
        extends: 'lighthouse:default',
        settings: {
          onlyCategories: [...LIGHTHOUSE_CATEGORIES],
          // robots.txt lo descarga Lighthouse con un margen fijo de 2 s: con la máquina cargada no llega y la auditoría da 0
          // aunque el fichero esté bien. Lo comprueban src/__tests__/robots.spec.ts y e2e/lighthouse.spec.ts.
          skipAudits: ['robots-txt'],
          formFactor: 'desktop',
          screenEmulation: { disabled: true },
        },
      },
    });
    if (!result) throw new Error('Lighthouse no ha devuelto informe');
    const { categories, audits } = result.lhr;

    const scores = {} as Record<LighthouseCategory, number>;
    const failing: LighthouseFinding[] = [];
    for (const category of LIGHTHOUSE_CATEGORIES) {
      scores[category] = categories[category]?.score ?? 0;
      for (const ref of categories[category]?.auditRefs ?? []) {
        const audit = audits[ref.id];
        if (!audit || ref.weight === 0 || audit.score === null || audit.score >= 1) continue;
        failing.push({ category, audit: audit.id, title: audit.title, score: audit.score });
      }
    }
    return { scores, failing };
  }
}
