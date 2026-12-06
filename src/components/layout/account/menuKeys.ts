// Teclado de los menús de la cuenta. Cada nivel (el menú y cada submenú) lleva data-menu-level y sus opciones
// data-menu-item; las flechas se mueven dentro del nivel en el que está el foco, sin pasar al otro.
const LEVEL = '[data-menu-level]';
const ITEM = '[data-menu-item]';

function itemsOf(level: HTMLElement): HTMLElement[] {
  return [...level.querySelectorAll<HTMLElement>(ITEM)].filter((item) => item.closest(LEVEL) === level);
}

/** Flechas arriba y abajo (en bucle), Inicio y Fin. Devuelve si la tecla era suya. */
export function moveMenuFocus(event: KeyboardEvent): boolean {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return false;
  const current = event.target instanceof HTMLElement ? event.target : null;
  const level = current?.closest<HTMLElement>(LEVEL);
  if (!current || !level) return false;

  const items = itemsOf(level);
  if (!items.length) return false;
  const last = items.length - 1;
  const index = items.indexOf(current);
  const next = {
    Home: 0,
    End: last,
    ArrowDown: index < 0 || index === last ? 0 : index + 1,
    ArrowUp: index <= 0 ? last : index - 1,
  }[event.key] ?? 0;

  event.preventDefault();
  items[next]?.focus();
  return true;
}

/** Lleva el foco a la opción marcada del nivel o, si no hay, a la primera. */
export function focusMenuLevel(level: HTMLElement | null | undefined) {
  if (!level) return;
  const items = itemsOf(level);
  (items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
}
