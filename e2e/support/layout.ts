import type { Page } from '@playwright/test';

/**
 * Lo que está mal colocado en las tablas que se ven, como «tipo | dónde | qué», para comparar con `[]`:
 * - `pagina`: la página se desplaza de lado.
 * - `palabra-partida`: una palabra que baja de línea por la mitad (la columna se ha estrechado por debajo de ella). Los
 *   códigos y direcciones que se pueden partir por cualquier sitio (`break-all`, `overflow-wrap: anywhere`, `code`) no
 *   cuentan.
 * - `sale-de-la-celda`: algo que pisa la columna de al lado.
 * - `recortado`: un texto cortado con «…».
 * - `tabla-cortada` / `sale-de-la-tarjeta`: la tabla pasa del borde de una caja que no se desplaza.
 */
export async function tableLayoutIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues = new Set<string>();
    const doc = document.documentElement;
    const visible = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const where = (el: Element) => {
      const title = el.closest('table')?.closest('section, .card, [role="dialog"]')?.querySelector('h1, h2, h3')?.textContent?.trim() ?? 'tabla';
      const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 30) ?? '';
      const cell = el.closest('td, th');
      const first = text(el.closest('tr')?.cells[0]);
      return `${title.slice(0, 40)} › ${first}${cell && cell !== el.closest('tr')?.cells[0] ? ` › ${text(cell)}` : ''}`;
    };

    const pageOverflow = doc.scrollWidth - doc.clientWidth;
    if (pageOverflow > 1) issues.add(`pagina | | ${pageOverflow}px`);

    // Sin DOM.Iterable en los tipos de los e2e: las listas del DOM, con Array.from.
    for (const table of Array.from(document.querySelectorAll('table'))) {
      if (!visible(table)) continue;

      const walker = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const parent = node.parentElement;
        if (!parent || !visible(parent) || parent.closest('code, pre')) continue;
        const style = getComputedStyle(parent);
        if (style.wordBreak === 'break-all' || style.overflowWrap === 'anywhere') continue;
        // Una palabra: lo que va entre espacios y guiones (después de un guion sí se puede bajar de línea).
        for (const match of node.data.matchAll(/[^\s\-‐-―/·]{2,}/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const lines = new Set(Array.from(range.getClientRects()).filter((r) => r.width > 0.5).map((r) => Math.round(r.bottom / 4)));
          if (lines.size > 1) issues.add(`palabra-partida | ${where(parent)} | ${match[0]}`);
        }
      }

      // Lo que se ve de cada celda (sus nodos, sin los ::after invisibles que agrandan la zona del dedo de una cabecera).
      for (const cell of Array.from(table.querySelectorAll('td, th'))) {
        if (!visible(cell) || cell.scrollWidth - cell.clientWidth <= 1) continue;
        const range = document.createRange();
        range.selectNodeContents(cell);
        const content = range.getBoundingClientRect();
        const box = cell.getBoundingClientRect();
        const out = Math.round(Math.max(content.right - box.right, box.left - content.left));
        if (content.width > 0 && out > 1) issues.add(`sale-de-la-celda | ${where(cell)} | ${out}px`);
      }
      for (const el of Array.from(table.querySelectorAll<HTMLElement>('*'))) {
        if (el.scrollWidth - el.clientWidth > 1 && getComputedStyle(el).textOverflow === 'ellipsis') issues.add(`recortado | ${where(el)} | ${el.textContent?.trim().slice(0, 30)}`);
      }

      // La caja que la contiene: la primera que no deja ver lo que sobresale.
      let box = table.parentElement;
      while (box && box !== document.body && getComputedStyle(box).overflowX === 'visible') box = box.parentElement;
      const scrolls = !!box && ['auto', 'scroll'].includes(getComputedStyle(box).overflowX);
      const rect = table.getBoundingClientRect();
      if (box && box !== document.body && !scrolls && rect.right > box.getBoundingClientRect().right + 1) {
        issues.add(`tabla-cortada | ${where(table)} | ${Math.round(rect.right - box.getBoundingClientRect().right)}px`);
      }
      const card = table.closest('.card');
      if (card && !scrolls) {
        const c = card.getBoundingClientRect();
        if (rect.right > c.right + 1 || rect.left < c.left - 1) issues.add(`sale-de-la-tarjeta | ${where(table)} | ${Math.round(rect.right - c.right)}px`);
      }
    }
    return [...issues];
  });
}

/**
 * Lo que está mal colocado en toda la página, no solo en sus tablas (para eso, `tableLayoutIssues`), como «tipo | qué»:
 * - `pagina`: se desplaza de lado.
 * - `sale-de-la-tarjeta`: un texto o un control que pasa del borde de su tarjeta (o del de la pantalla, sin tarjeta).
 * - `palabra-partida`: una palabra, o lo unido con un espacio duro («6897,00 €»), que baja de línea por la mitad, salvo
 *   donde se puede partir (`break-all`…).
 * - `recortado`: un texto cortado con «…».
 * - `campo-cortado`: un campo de solo lectura que no enseña entero lo que lleva escrito.
 */
export async function pageLayoutIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues = new Set<string>();
    const doc = document.documentElement;
    const short = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim().slice(0, 50) ?? '';
    const visible = (el: Element) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const hidden = (el: Element) => !!el.closest('.sr-only, [aria-hidden="true"], [inert], svg, script, style') || !visible(el);

    const pageOverflow = doc.scrollWidth - doc.clientWidth;
    if (pageOverflow > 1) issues.add(`pagina | ${pageOverflow}px`);

    // El borde que no se puede pasar: el de su tarjeta (o panel que recorta) o, sin ella, el de la pantalla.
    const limitOf = (el: Element) => {
      const box = el.closest('.card, [role="dialog"], [data-page-surface]')?.getBoundingClientRect();
      return Math.min(doc.clientWidth, box?.right ?? doc.clientWidth);
    };
    const checkEdge = (el: Element, rect: DOMRect, what: string) => {
      const out = Math.round(rect.right - limitOf(el));
      if (rect.width > 2 && out > 1) issues.add(`sale-de-la-tarjeta | ${what} | ${out}px`);
    };

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const parent = node.parentElement;
      if (!parent || !node.data.trim() || hidden(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      checkEdge(parent, range.getBoundingClientRect(), short(node.data));
      const style = getComputedStyle(parent);
      if (style.wordBreak === 'break-all' || style.overflowWrap === 'anywhere' || parent.closest('code, pre')) continue;
      for (const match of node.data.matchAll(/\S+(?:\u00a0\S+)+|[^\s\-‐-―/·@._]{3,}/g)) {
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const lines = new Set(Array.from(range.getClientRects()).filter((r) => r.width > 0.5).map((r) => Math.round(r.bottom / 4)));
        if (lines.size > 1) issues.add(`palabra-partida | ${short(node.data)} | ${match[0]}`);
      }
    }

    for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
      const beyond = el.scrollWidth - el.clientWidth;
      if (beyond <= 1 || hidden(el)) continue;
      const style = getComputedStyle(el);
      if (style.textOverflow === 'ellipsis') issues.add(`recortado | ${short(el.textContent)}`);
      if (['auto', 'scroll'].includes(style.overflowX)) issues.add(`se-desplaza | ${short(el.textContent)} | ${beyond}px`);
    }
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('button, input, a.btn-primary, a.btn-secondary'))) {
      if (hidden(el)) continue;
      checkEdge(el, el.getBoundingClientRect(), short(el.textContent) || el.id || el.tagName);
      if (el instanceof HTMLInputElement && el.readOnly && el.value && el.scrollWidth - el.clientWidth > 1) issues.add(`campo-cortado | ${el.value}`);
    }
    return [...issues];
  });
}

/** Las anchuras en que se mira que nada se salga: del móvil más estrecho a la pantalla más grande. */
export const LAYOUT_WIDTHS = [280, 320, 360, 375, 414, 640, 768, 1024, 1366, 1920, 2560] as const;
