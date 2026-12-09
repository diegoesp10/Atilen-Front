import { onScopeDispose } from 'vue';

/** Lo que dice que la persona ya se mueve por la página por su cuenta: desde ahí no se la vuelve a llevar a ningún sitio. */
const USER_MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
/** Lo bastante para que lleguen las tarjetas que cargan sus datos aparte; pasado, el sitio ya es el que es. */
export const SETTLE_MS = 2500;

/**
 * Bajar a una sección cuando se llega con un ancla (#equipos) a una página cuyas tarjetas de arriba cargan después: al
 * crecer, empujan la sección hacia abajo y el salto se queda corto. `reveal` baja al momento (respetando su scroll-margin)
 * y la mantiene arriba mientras la página cambia de alto, hasta que la persona toca, pulsa o mueve la rueda, o pasan
 * `settleMs`. Al desmontarse quien lo usa, se deja de vigilar.
 */
export function useSettledScroll(settleMs = SETTLE_MS) {
  let stop: (() => void) | null = null;

  function reveal(target: HTMLElement) {
    stop?.();
    const align = () => target.scrollIntoView({ block: 'start', behavior: 'instant' });
    align();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(document.body);
    const timer = window.setTimeout(() => stop?.(), settleMs);
    const end = () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      for (const type of USER_MOVES) window.removeEventListener(type, end);
      if (stop === end) stop = null;
    };
    for (const type of USER_MOVES) window.addEventListener(type, end, { passive: true });
    stop = end;
  }

  onScopeDispose(() => stop?.());
  return { reveal };
}
