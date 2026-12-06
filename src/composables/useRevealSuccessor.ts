import { nextTick, onBeforeUnmount, type Ref } from 'vue';
import { LOADER_REVEAL_MS } from '@/utils/loaderTiming';
import { EASE_OUT, prefersReducedMotion } from '@/utils/motion';

/**
 * Lo que ocupa el sitio de un indicador de carga cuando se va (el contenido que ha llegado o el aviso de que algo ha
 * fallado) entra con un fundido corto en vez de aparecer de golpe, sin tocar la página que lo pinta: al desmontarse, el
 * indicador apunta qué hermanos tenía y, ya con la página pintada de nuevo, anima los que son nuevos. Solo si el
 * indicador llegó a verse (`seen`) y sin animar para quien pide menos movimiento.
 */
export function useRevealSuccessor(root: Ref<HTMLElement | null>, seen: () => boolean) {
  onBeforeUnmount(() => {
    const el = root.value;
    const parent = el?.parentElement;
    if (!el || !parent || !seen() || prefersReducedMotion()) return;
    const before = new Set<Element>(parent.children);
    // nextTick: cuando acaba el repintado en curso, que es el que mete el contenido nuevo.
    void nextTick(() => {
      if (!parent.isConnected) return;
      for (const child of parent.children) {
        if (before.has(child) || !(child instanceof HTMLElement) || typeof child.animate !== 'function') continue;
        child.animate(
          [
            { opacity: 0, transform: 'translateY(4px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: LOADER_REVEAL_MS, easing: EASE_OUT },
        );
      }
    });
  });
}
