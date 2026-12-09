import { computed, onScopeDispose, shallowReactive, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useMediaQuery } from '@vueuse/core';

/**
 * Dónde salen los avisos flotantes. Van arriba, bajo la cabecera; pero en el móvil (por debajo de sm) el panel de la
 * campanita se abre en ese mismo sitio, a lo ancho, y lo taparían justo cuando uno acaba de pulsar algo en él. Mientras
 * un panel así está abierto, los avisos salen abajo. En pantallas anchas no chocan: el panel cuelga de la campana, a la
 * derecha, y los avisos van a la izquierda.
 */
const topPanels = shallowReactive(new Set<symbol>());

/** Un panel que, abierto, ocupa en el móvil la parte de arriba (bajo la cabecera): los avisos flotantes no lo tapan. */
export function useKeepToastsOffTop(open: MaybeRefOrGetter<boolean>) {
  const id = Symbol('panel de arriba');
  watch(() => toValue(open), (value) => void (value ? topPanels.add(id) : topPanels.delete(id)), { immediate: true });
  onScopeDispose(() => topPanels.delete(id));
}

/** Hay un panel arriba en el móvil: los avisos flotantes tienen que ir abajo. */
export function useToastTopTaken() {
  const narrow = useMediaQuery('(max-width: 639px)');
  return computed(() => narrow.value && topPanels.size > 0);
}
