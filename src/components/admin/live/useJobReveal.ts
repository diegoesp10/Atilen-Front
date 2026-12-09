import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

/**
 * Ir al apartado de un trabajo (al lanzarlo desde «Trabajos y scrapeos» o al pulsar su tarjeta): baja hasta su
 * `#live-<trabajo>` y lo recuadra un momento. El de `focus` se enseña una vez, en cuanto hay datos que pintar.
 */
export function useJobReveal(focus: () => string | null | undefined, hasData: () => boolean) {
  const highlighted = ref<string | null>(null);
  let glow: ReturnType<typeof setTimeout> | null = null;
  let focusShown = false;

  async function reveal(job: string) {
    await nextTick();
    const section = document.getElementById(`live-${job}`);
    if (!section) return;
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    highlighted.value = job;
    if (glow) clearTimeout(glow);
    glow = setTimeout(() => { highlighted.value = null; }, 2_500);
  }

  function revealFocus() {
    const job = focus();
    if (focusShown || !job || !hasData()) return;
    focusShown = true;
    void reveal(job);
  }

  watch(focus, () => {
    focusShown = false;
    revealFocus();
  });

  onBeforeUnmount(() => {
    if (glow) clearTimeout(glow);
  });

  return { highlighted, reveal, revealFocus };
}
