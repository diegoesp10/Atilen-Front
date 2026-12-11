import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { closeLayer, isTopLayer, layerZIndex, openLayer } from '@/composables/useModalStack';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Lo que hace de una capa a pantalla completa (el visor de imágenes) una ventana de verdad, mientras está montada:
 * - es una capa de la pila (useModalStack): queda encima de lo que ya estaba abierto (un modal, el buscador), la página
 *   de debajo no hace scroll y el césped del fondo se para;
 * - Escape la cierra sin llegar a lo de debajo, que sigue abierto;
 * - el foco entra al abrirla (en `initial`), el tabulador no lo saca y, al cerrarla, vuelve a donde estaba.
 *
 * `onKeydown` va en el elemento raíz, que tiene el foco o lo tiene algo de dentro.
 */
export function useLightbox(root: Ref<HTMLElement | null>, initial: Ref<HTMLElement | null>, close: () => void) {
  const layer = ref<number | null>(null);
  const zIndex = computed(() => layerZIndex(layer.value));
  let previous: HTMLElement | null = null;

  const focusTarget = () => initial.value ?? root.value;

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !root.value) return;
    const items = Array.from(root.value.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (!first || !last) {
      event.preventDefault();
      root.value.focus();
    } else if (event.shiftKey && (active === first || active === root.value)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // Si el foco acaba fuera (se vuelve a la pestaña, un programa lo mueve), vuelve dentro mientras sea la capa de arriba.
  function onFocusIn(event: FocusEvent) {
    const target = event.target;
    if (!root.value || !(target instanceof Node) || root.value.contains(target) || !isTopLayer(layer.value)) return;
    focusTarget()?.focus({ preventScroll: true });
  }

  onMounted(() => {
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    layer.value = openLayer();
    document.addEventListener('focusin', onFocusIn);
    focusTarget()?.focus({ preventScroll: true });
  });

  onBeforeUnmount(() => {
    document.removeEventListener('focusin', onFocusIn);
    closeLayer(layer.value);
    layer.value = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    previous = null;
  });

  return { zIndex, onKeydown };
}
