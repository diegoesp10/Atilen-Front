import { computed, ref } from 'vue';
import { useEventListener, useMediaQuery } from '@vueuse/core';

// Los campos que sacan el teclado de la pantalla al tocarlos (no las casillas, los botones ni los selectores de color).
const TYPED_INPUTS = new Set(['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number']);

function opensKeyboard(element: Element | null): boolean {
  if (element instanceof HTMLTextAreaElement) return !element.readOnly && !element.disabled;
  if (element instanceof HTMLInputElement) return !element.readOnly && !element.disabled && TYPED_INPUTS.has(element.type);
  return element instanceof HTMLElement && element.isContentEditable;
}

/**
 * Si, con el dedo, se está escribiendo en un campo: el teclado de la pantalla está a la vista y lo que va fijo abajo
 * (la barra de navegación) le quitaría sitio o quedaría encima de él. El navegador no avisa de que el teclado se abre, así
 * que se deduce del foco.
 */
export function useOnScreenKeyboard() {
  const touch = useMediaQuery('(pointer: coarse)');
  const typing = ref(false);
  const update = () => {
    typing.value = opensKeyboard(document.activeElement);
  };
  useEventListener(document, 'focusin', update);
  // Al pasar de un campo a otro, entre el focusout y el focusin el foco está en <body>: se mira cuando ya ha llegado.
  useEventListener(document, 'focusout', () => requestAnimationFrame(update));
  return computed(() => touch.value && typing.value);
}
