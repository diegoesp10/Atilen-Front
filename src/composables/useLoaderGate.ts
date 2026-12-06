import { getCurrentScope, onScopeDispose, readonly, ref, watch, type Ref } from 'vue';
import { LOADER_MIN_MS } from '@/utils/loaderTiming';

export interface LoaderGateOptions {
  /** Cuánto espera a aparecer (0: en el momento). */
  delayMs?: number;
  /** Lo menos que se queda a la vista una vez que ha aparecido. */
  minMs?: number;
}

/**
 * Si un indicador de carga se ve, a partir de si hay algo cargando: aparece tras `delayMs` y, una vez a la vista, no se
 * va antes de `minMs` aunque la carga acabe antes, así nunca parpadea. Si vuelve a cargar mientras espera para irse, se
 * queda.
 */
export function useLoaderGate(loading: () => boolean, { delayMs = 0, minMs = LOADER_MIN_MS }: LoaderGateOptions = {}): Readonly<Ref<boolean>> {
  const visible = ref(false);
  let shownAt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  const show = () => {
    visible.value = true;
    shownAt = Date.now();
  };
  const hide = () => {
    visible.value = false;
  };

  watch(
    loading,
    (active) => {
      clear();
      if (active) {
        if (visible.value) return;
        if (delayMs > 0) timer = setTimeout(show, delayMs);
        else show();
        return;
      }
      if (!visible.value) return;
      const rest = shownAt + minMs - Date.now();
      if (rest > 0) timer = setTimeout(hide, rest);
      else hide();
    },
    { immediate: true },
  );

  if (getCurrentScope()) onScopeDispose(clear);
  return readonly(visible);
}
