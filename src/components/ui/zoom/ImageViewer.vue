<script setup lang="ts">
import { ref } from 'vue';
import { useLightbox } from './useLightbox';
import { fitVariables } from './zoom';

/**
 * El visor de imágenes: la imagen grande, centrada y sin deformar sobre el velo oscuro, en una tarjeta clara (los
 * escudos y las fotos recortadas no tienen fondo propio) y con el nombre debajo. Se cierra con la equis, con Escape o
 * pulsando fuera de la imagen; mientras está abierto, el foco no sale de él y la página de debajo no se mueve. Lo abre
 * ZoomableImage: los escudos y las fotos de toda la app.
 */
defineProps<{
  /** La imagen más grande que haya: el escudo original, no la miniatura. */
  src: string;
  /** Qué es: el nombre de la ventana y el texto alternativo de la imagen («Escudo de CD Vallobín»). */
  label: string;
  /** Lo que va debajo de la imagen: de quién es. */
  caption?: string | null;
}>();
const emit = defineEmits<{ close: [] }>();

const root = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
const close = () => emit('close');
const { zIndex, onKeydown } = useLightbox(root, closeButton, close);

const state = ref<'loading' | 'ready' | 'error'>('loading');
const fit = ref<Record<string, string>>({});

// La proporción sale de cómo la pinta el navegador a 100 px de ancho, no de naturalWidth y naturalHeight: de un SVG que
// solo trae su caja (viewBox), como muchos escudos, dan el tamaño por defecto (300 × 150) y lo deformarían.
function onLoad(event: Event) {
  const image = event.target as HTMLImageElement;
  const { width, height } = image.getBoundingClientRect();
  fit.value = fitVariables(image.naturalWidth, height > 0 ? width / height : 0);
  state.value = 'ready';
}
</script>

<template>
  <Teleport to="body">
    <div
      ref="root"
      role="dialog"
      aria-modal="true"
      :aria-label="label"
      tabindex="-1"
      class="image-viewer fixed inset-0 flex flex-col overflow-y-auto overscroll-contain bg-scrim/90 px-4 pb-[calc(var(--safe-bottom)+1rem)] pt-[calc(var(--safe-top)+4rem)] outline-none"
      :style="{ zIndex }"
      @click.self="close"
      @keydown="onKeydown"
    >
      <button
        ref="closeButton"
        type="button"
        class="image-viewer-close fixed right-3 top-[calc(var(--safe-top)+0.75rem)] grid h-11 w-11 place-items-center rounded-full bg-surface text-slate-700 shadow-card ring-1 ring-line transition-colors hover:bg-surface-2 hover:text-slate-900 sm:right-4"
        aria-label="Cerrar"
        title="Cerrar (Esc)"
        @click="close"
      >
        <Icon icon="xmark" class="h-5 w-5" />
      </button>
      <figure class="image-viewer-figure m-auto flex max-w-full flex-col items-center gap-3" @click.self="close">
        <div class="relative max-w-full overflow-hidden rounded-2xl bg-surface p-(--frame-pad) shadow-card ring-1 ring-line">
          <!-- Mientras carga, invisible y a 100 px de ancho: así se mide su proporción al llegar. -->
          <img
            v-show="state !== 'error'"
            :src="src"
            :alt="label"
            :class="state === 'ready' ? 'image-viewer-image block object-contain' : 'invisible absolute left-0 top-0 h-auto w-[100px]'"
            :style="fit"
            decoding="async"
            @load="onLoad"
            @error="state = 'error'"
          />
          <div v-if="state === 'loading'" class="grid h-32 w-32 place-items-center" role="status">
            <span class="busy-spinner h-6 w-6 text-brand-500" aria-hidden="true" />
            <span class="sr-only">Cargando la imagen</span>
          </div>
          <p v-else-if="state === 'error'" role="alert" class="w-64 max-w-full px-3 py-6 text-center text-sm text-slate-600">
            No se ha podido abrir la imagen. Prueba otra vez en un momento.
          </p>
        </div>
        <figcaption v-if="caption" class="max-w-full break-words text-center text-sm font-semibold text-white">{{ caption }}</figcaption>
      </figure>
    </div>
  </Teleport>
</template>

<style scoped>
.image-viewer {
  --frame-pad: 0.75rem;
}
@media (min-width: 40rem) {
  .image-viewer {
    --frame-pad: 1rem;
  }
}

/* El hueco de la imagen: el ancho de la pantalla y el alto que dejan la equis, el nombre y los márgenes (y las zonas
   seguras del móvil). Llena el que le toque sin deformarse (--ratio) y sin pasar del doble de su tamaño (--max-w). */
.image-viewer-image {
  --avail-w: calc(100vw - 2rem - 2 * var(--frame-pad));
  --avail-h: calc(100dvh - var(--safe-top) - var(--safe-bottom) - 8rem - 2 * var(--frame-pad));
  width: min(var(--avail-w), calc(var(--avail-h) * var(--ratio, 1)), var(--max-w, 100vw));
  height: auto;
  aspect-ratio: var(--ratio, 1);
}

.image-viewer-close:focus-visible {
  outline: 2px solid var(--t-brand-400);
  outline-offset: 2px;
}

/* Entra con un fundido y la imagen crece un poco; sin animación si el sistema pide menos movimiento. Se cierra al
   momento. */
@media (prefers-reduced-motion: no-preference) {
  .image-viewer {
    animation: image-viewer-fade 160ms ease-out;
  }
  .image-viewer-figure {
    animation: image-viewer-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
}

@keyframes image-viewer-fade {
  from {
    opacity: 0;
  }
}

@keyframes image-viewer-in {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}
</style>
