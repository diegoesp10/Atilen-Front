/** Lo que se amplía: el escudo de un equipo o de un club, o la foto de una persona (jugador, técnico, cuenta). */
export type ZoomKind = 'crest' | 'photo';

/**
 * Cómo se amplía una imagen según dónde está:
 * - `button`: se pulsa con el ratón, con el dedo o, con el foco, con Enter o espacio. También dentro de un enlace o de
 *   una fila que se pulsa: ampliar no sigue el enlace ni hace lo de la fila, y el resto de la fila sigue igual.
 * - `pointer`: dentro de un botón (una tarjeta o una fila que es un botón) se amplía con el ratón o el dedo, pero no
 *   entra en el recorrido del teclado: un control dentro de un botón no lo ve el lector de pantalla (la regla
 *   nested-interactive de axe). Con el teclado, el botón hace lo suyo.
 * - `off`: no se amplía. Sin imagen (las iniciales o el escudo genérico) o dentro de algo que se elige (una opción de
 *   un desplegable, una pestaña, una casilla), donde pulsar la imagen tiene que elegir.
 */
export type ZoomMode = 'button' | 'pointer' | 'off';

const CHOICE_ROLES = ['option', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'tab', 'radio', 'checkbox', 'switch', 'treeitem'];
const CHOICE = CHOICE_ROLES.map((role) => `[role="${role}"]`).join(', ');
const CONTROL = 'button, [role="button"], summary';

/** Cómo se amplía la imagen que pinta `element`, por lo que tiene alrededor (ver ZoomMode). */
export function zoomModeFor(element: Element | null): ZoomMode {
  const parent = element?.parentElement;
  if (!parent) return 'button';
  if (parent.closest(CHOICE)) return 'off';
  if (parent.closest(CONTROL)) return 'pointer';
  return 'button';
}

/** Los textos del visor: lo que dice el botón al lector de pantalla y el nombre de la ventana (y de la imagen). */
export function zoomTexts(kind: ZoomKind, name: string): { trigger: string; dialog: string } {
  const who = name.trim();
  const what = kind === 'crest' ? 'el escudo' : 'la foto';
  const title = kind === 'crest' ? 'Escudo' : 'Foto';
  return {
    trigger: who ? `Ver en grande ${what} de ${who}` : `Ver en grande ${what}`,
    dialog: who ? `${title} de ${who}` : title,
  };
}

/** Lo más que se agranda una imagen: al doble aún se ve bien; más allá, borrosa. */
export const MAX_UPSCALE = 2;

/**
 * Lo que mide al menos su lado largo, si cabe en la pantalla: una imagen pequeña o un SVG que solo trae su caja (el
 * navegador le da 150 px de alto) también se ven grandes.
 */
export const MIN_LONG_SIDE = 512;

/**
 * Las medidas de la imagen en el visor, en variables de CSS: su proporción (`ratio`, ancho entre alto, para no
 * deformarla) y el ancho al que puede llegar: el doble de su tamaño y nunca menos de MIN_LONG_SIDE por el lado largo.
 * El hueco de la pantalla lo pone el CSS del visor, así que no hay que volver a calcular nada al girar el móvil. Sin
 * proporción, cuadrada; sin ancho propio, hasta donde quepa.
 */
export function fitVariables(naturalWidth: number, ratio: number): Record<string, string> {
  const shape = ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
  const naturalLong = naturalWidth > 0 ? (shape >= 1 ? naturalWidth : naturalWidth / shape) : Number.POSITIVE_INFINITY;
  const longSide = Math.max(naturalLong * MAX_UPSCALE, MIN_LONG_SIDE);
  const maxWidth = shape >= 1 ? longSide : longSide * shape;
  return {
    '--ratio': String(Number(shape.toFixed(4))),
    '--max-w': Number.isFinite(maxWidth) ? `${Math.round(maxWidth)}px` : '100vw',
  };
}
