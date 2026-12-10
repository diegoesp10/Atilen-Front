import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Comprobaciones de accesibilidad que se ejecutan de verdad en el navegador, en vez de afirmarlas en un comentario:
 * - `expectAccessible`: axe-core con las reglas de WCAG 2.2 A y AA (contraste incluido) sobre lo que hay en pantalla.
 * - `expectFingerSized`: con el dedo (pointer: coarse), nada que se pulse por debajo de 44 × 44 px de zona táctil.
 */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export interface AccessibleOptions {
  /** Partes de la página que el test no revisa (selectores CSS), con su motivo al lado en el test. */
  exclude?: string[];
}

export async function axeViolations(page: Page, { exclude = [] }: AccessibleOptions = {}) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of exclude) builder = builder.exclude(selector);
  const { violations } = await builder.analyze();
  return violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map((n) => `${n.html.replace(/\s+/g, ' ').slice(0, 160)} → ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`),
  }));
}

/** Sin incumplimientos de WCAG 2.2 AA en lo que se ve ahora (cada tema se comprueba aparte: el contraste cambia). */
export async function expectAccessible(page: Page, options?: AccessibleOptions) {
  expect(await axeViolations(page, options), 'incumplimientos de accesibilidad (axe)').toEqual([]);
}

/** Lado mínimo de la zona táctil (WCAG 2.5.5 y las guías de iOS y Android). */
export const TAP_MIN = 44;

export interface TapTarget {
  html: string;
  width: number;
  height: number;
}

/**
 * Lo que se puede pulsar y se ve, con su zona táctil más pequeña que `min`. La zona es la caja del elemento o, si es
 * mayor, la de su `::after` (la utilidad `tap-target` la agranda sin cambiar el dibujo); una casilla cuenta con su
 * etiqueta. No cuentan los enlaces dentro de una frase (la excepción «en línea» de WCAG) ni lo desactivado.
 */
export async function smallTapTargets(page: Page, min = TAP_MIN): Promise<TapTarget[]> {
  return page.evaluate((minSide) => {
    const selector = [
      'a[href]', 'button', 'summary', 'select', 'textarea',
      'input:not([type="hidden"])',
      '[role="button"]', '[role="tab"]', '[role="switch"]', '[role="checkbox"]', '[role="radio"]',
      '[role="menuitem"]', '[role="option"]', '[role="link"]',
    ].join(',');

    const pseudoBox = (el: Element) => {
      const after = getComputedStyle(el, '::after');
      if (after.content === 'none' || after.position !== 'absolute') return { width: 0, height: 0 };
      return { width: parseFloat(after.width) || 0, height: parseFloat(after.height) || 0 };
    };

    const inlineInText = (el: HTMLElement) => {
      if (el.tagName !== 'A' || getComputedStyle(el).display !== 'inline') return false;
      const parentText = el.parentElement?.textContent?.trim() ?? '';
      return parentText.length > (el.textContent?.trim().length ?? 0) + 3;
    };

    const labelOf = (el: HTMLElement) =>
      el instanceof HTMLInputElement ? (el.closest('label') ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null)) : null;

    const found: { html: string; width: number; height: number }[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      if (el.closest('[inert], [aria-hidden="true"]')) continue;
      if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') continue;
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const rect = el.getBoundingClientRect();
      // Lo que solo existe para el lector de pantalla o el teclado (sr-only, el input de un archivo tras su botón).
      if (rect.width <= 2 || rect.height <= 2) continue;
      if (inlineInText(el)) continue;

      const label = labelOf(el)?.getBoundingClientRect();
      const pseudo = pseudoBox(el);
      const width = Math.max(rect.width, pseudo.width, label?.width ?? 0);
      const height = Math.max(rect.height, pseudo.height, label?.height ?? 0);
      // Medio píxel de margen por el redondeo de las cajas.
      if (width + 0.5 >= minSide && height + 0.5 >= minSide) continue;
      found.push({ html: el.outerHTML.replace(/\s+/g, ' ').slice(0, 160), width: Math.round(width), height: Math.round(height) });
    }
    return found;
  }, min);
}

/** Con el dedo, todo lo que se pulsa tiene al menos `TAP_MIN` de lado (el proyecto «movil» simula el dedo). */
export async function expectFingerSized(page: Page) {
  expect(await smallTapTargets(page), `controles por debajo de ${TAP_MIN} px para el dedo`).toEqual([]);
}
