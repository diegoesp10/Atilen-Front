import { getCurrentScope, onScopeDispose, readonly, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';

// setTimeout no espera más de 2^31 − 1 ms (unos 24,8 días): más lejos, se vuelve a mirar al cumplirse ese plazo.
const MAX_DELAY_MS = 2 ** 31 - 1;

/**
 * Si ya ha llegado la hora `at` (ISO): cambia sola en ese momento, sin recargar la página ni preguntar al servidor, también
 * sin conexión. Sin hora (o con una que no se entiende), false. Con el móvil en reposo, el navegador puede retrasar el
 * aviso hasta que se vuelve a la página: entonces cambia en el momento.
 */
export function useTimeReached(at: MaybeRefOrGetter<string | null | undefined>) {
  const reached = ref(false);
  let timer: ReturnType<typeof setTimeout> | null = null;

  function clear() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function check() {
    clear();
    const value = toValue(at);
    const time = value ? Date.parse(value) : Number.NaN;
    if (Number.isNaN(time)) {
      reached.value = false;
      return;
    }
    const left = time - Date.now();
    reached.value = left <= 0;
    if (!reached.value) timer = setTimeout(check, Math.min(left, MAX_DELAY_MS));
  }

  watch(() => toValue(at), check, { immediate: true });
  if (getCurrentScope()) onScopeDispose(clear);
  return readonly(reached);
}
