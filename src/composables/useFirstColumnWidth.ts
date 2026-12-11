import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/**
 * Ancho de la primera columna de una tabla (el de su primera celda de cabecera), al día si cambia. Para fijar una segunda
 * columna justo detrás de la primera: la primera tiene un ancho de partida, pero crece cuando una palabra de un nombre
 * no cabe en él (antes que partirla), y la segunda tiene que correrse lo mismo para no taparla.
 */
export function useFirstColumnWidth(container: Ref<HTMLElement | null>) {
  const width = ref<number | null>(null);
  let observer: ResizeObserver | null = null;

  onMounted(() => {
    const cell = container.value?.querySelector('thead tr > :first-child');
    if (!cell || typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(() => {
      width.value = cell.getBoundingClientRect().width;
    });
    observer.observe(cell);
  });

  onBeforeUnmount(() => observer?.disconnect());

  return width;
}
