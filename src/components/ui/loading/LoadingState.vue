<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import BrandMark from '@/components/layout/BrandMark.vue';
import Alert from '@/components/ui/Alert.vue';
import { useRevealSuccessor } from '@/composables/useRevealSuccessor';
import { useLoadingStore } from '@/stores/loading';
import { LOADER_GIVE_UP_MS, LOADER_SLOW_MS } from '@/utils/loaderTiming';
import LoadingSkeleton from './LoadingSkeleton.vue';
import { COMPACT_SHAPES, type LoadingShape } from './shapes';

/**
 * El indicador de carga de toda la app, en el sitio de lo que va a llegar: el logotipo animado con lo que se está
 * cargando («Cargando la ficha…») y, debajo, el esqueleto con la forma de la página. Se pinta en el momento en que
 * empieza la carga y no se va antes de LOADER_MIN_MS (api/http.ts hace esperar a la respuesta lo que falte); el
 * contenido que llega entra con un fundido. Si tarda, lo dice; si no llega, ofrece volver a intentarlo.
 *
 * Va donde la página espera datos para enseñar algo (al abrir una página, una ficha, una pestaña o al buscar). No en las
 * recargas silenciosas de las páginas en directo ni en los botones, que tienen su propio v-busy.
 */
const props = withDefaults(
  defineProps<{
    /** Qué se está cargando, dicho para quien lo espera: «Cargando la ficha», «Calculando las estadísticas». */
    label: string;
    shape?: LoadingShape;
    /** Cuántas filas, tarjetas o barras (cada forma tiene las suyas). */
    count?: number;
    /** Lo que hace «Volver a intentarlo» cuando se agota la espera; sin él, se recarga la página. */
    onRetry?: () => void;
  }>(),
  { shape: 'lines', count: undefined, onRetry: undefined },
);

const loading = useLoadingStore();
const root = ref<HTMLElement | null>(null);
const text = computed(() => props.label.replace(/…$/, ''));
const compact = computed(() => COMPACT_SHAPES.has(props.shape));
const slow = ref(false);
const gaveUp = ref(false);

let placeholder: number | null = null;
let frame = 0;
const timers: ReturnType<typeof setTimeout>[] = [];
let seen = false;

onMounted(() => {
  placeholder = loading.addPlaceholder();
  // El primer fotograma con el indicador: desde ahí cuenta el mínimo (si la respuesta llega antes, no llega a verse).
  frame = requestAnimationFrame(() => {
    seen = true;
    if (placeholder !== null) loading.placeholderPainted(placeholder, performance.now());
  });
  startClock();
});

// Los avisos de «tarda» y «no llega», contando desde que empieza a esperar (o desde «Volver a intentarlo»).
function startClock() {
  stopClock();
  slow.value = false;
  gaveUp.value = false;
  timers.push(setTimeout(() => (slow.value = true), LOADER_SLOW_MS));
  timers.push(setTimeout(() => (gaveUp.value = true), LOADER_GIVE_UP_MS));
}

function stopClock() {
  timers.forEach(clearTimeout);
  timers.length = 0;
}

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  stopClock();
  if (placeholder !== null) loading.removePlaceholder(placeholder);
  placeholder = null;
});

useRevealSuccessor(root, () => seen);

function retry() {
  if (props.onRetry) {
    startClock();
    props.onRetry();
  } else {
    window.location.reload();
  }
}
</script>

<template>
  <div ref="root" class="loading-state" role="status" aria-live="polite" :aria-busy="!gaveUp">
    <!-- Sin role propio: ya va dentro de una zona que se anuncia. -->
    <Alert v-if="gaveUp" kind="warning" icon="hourglass-half" role="presentation">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p class="min-w-0 flex-1 basis-56"><strong class="font-semibold">No llega la respuesta.</strong> Comprueba tu conexión a internet y vuelve a intentarlo.</p>
        <button type="button" class="btn-secondary btn-sm shrink-0" @click="retry">
          <Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Volver a intentarlo
        </button>
      </div>
    </Alert>

    <template v-else>
      <div class="flex items-center gap-3" :class="shape === 'mark' ? 'justify-center py-6' : compact ? 'mb-3' : 'mb-5'">
        <BrandMark :size="compact ? 22 : 30" animated class="shrink-0" />
        <div class="min-w-0">
          <p class="font-medium text-slate-700" :class="compact ? 'text-xs' : 'text-sm'">{{ text }}…</p>
          <Transition name="loading-note">
            <p v-if="slow" class="text-xs text-slate-500">Está tardando más de lo normal; seguimos esperando la respuesta.</p>
          </Transition>
        </div>
      </div>
      <!-- Una forma propia de ese sitio, con piezas .skeleton; si no, la de `shape`. -->
      <div v-if="$slots.default" aria-hidden="true"><slot /></div>
      <LoadingSkeleton v-else-if="shape !== 'mark'" :shape="shape" :count="count" aria-hidden="true" />
    </template>
  </div>
</template>

<style scoped>
/* Aparece en el momento, con un fundido corto para que no sea un golpe. */
.loading-state {
  animation: loading-in 0.2s ease-out;
}
@keyframes loading-in {
  from {
    opacity: 0;
  }
}
.loading-note-enter-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.loading-note-enter-from {
  opacity: 0;
  transform: translateY(-2px);
}
</style>
