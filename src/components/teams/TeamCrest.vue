<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { apiBaseUrl } from '@/api/http';
import ZoomableImage from '@/components/ui/zoom/ZoomableImage.vue';

/**
 * Escudo de un equipo. Si la API lo sirve (ruta relativa /api/teams/{id}/crest) se le antepone la URL de la API; si no
 * hay escudo o la imagen falla, se muestra una insignia con las iniciales para que ningún equipo quede sin imagen.
 *
 * Con `bare`, sin el círculo de fondo ni el aro: para pintarlo encima de un relleno de color (los partidos del
 * calendario), donde el círculo claro quedaba como una mancha. Sin escudo, las iniciales van en un aro del color de la letra.
 *
 * Con `shape="tile"`, en una tesela cuadrada de esquinas redondeadas y con margen: el escudo se ve entero, sin que el
 * círculo le recorte las puntas (la cabecera de la ficha del equipo). `decorative` lo deja sin título ni texto
 * alternativo cuando va junto al nombre del equipo, que ya dice de quién es.
 *
 * Con escudo, al pulsarlo se ve en grande, el original y no la miniatura (ZoomableImage), también dentro de un enlace o
 * de una fila que se pulsa; `zoomable` en false solo en los selectores, donde pulsar el escudo elige el equipo.
 */
const props = withDefaults(
  defineProps<{
    src: string | null | undefined;
    name: string;
    shortName?: string | null;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    shape?: 'round' | 'tile';
    bare?: boolean;
    decorative?: boolean;
    zoomable?: boolean;
  }>(),
  { shortName: null, size: 'md', shape: 'round', bare: false, decorative: false, zoomable: true },
);

const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });

const url = computed(() => {
  if (!props.src || failed.value) return null;
  return props.src.startsWith('/') ? `${apiBaseUrl}${props.src}` : props.src;
});

// Los escudos de la API vienen en miniaturas de 64, 128 y 192 px: el navegador elige la que pide la pantalla (con
// `sizes`, el lado al que se pinta) en vez de bajar el original, que puede pesar más de 100 KB.
const THUMBNAILS = [64, 128, 192];
const thumbnail = (width: number) => `${url.value}${url.value!.includes('?') ? '&' : '?'}size=${width}`;
const fromApi = computed(() => url.value !== null && props.src!.startsWith('/api/teams/'));
const srcset = computed(() => (fromApi.value ? THUMBNAILS.map((w) => `${thumbnail(w)} ${w}w`).join(', ') : undefined));
const imgSrc = computed(() => (fromApi.value ? thumbnail(128) : url.value));

const initials = computed(() => {
  const short = props.shortName?.trim();
  if (short && short.length <= 3) return short.toUpperCase();
  const words = props.name.split(/\s+/).filter((w) => w.length > 2 && !/^(cd|cf|fc|ud|sd|ad|cp|rc|uc|sad|club|de|del|la|el|los|las)$/i.test(w));
  const letters = (words.length > 0 ? words : props.name.split(/\s+/)).slice(0, 2).map((w) => w[0] ?? '').join('');
  return letters.toUpperCase() || '?';
});

const sizeClasses: Record<NonNullable<typeof props.size>, string> = {
  xs: 'h-5 w-5 text-2xs',
  sm: 'h-8 w-8 text-2xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-sm',
  xl: 'h-16 w-16 text-base sm:h-20 sm:w-20 sm:text-lg',
};
// El lado mayor al que se pinta: con él elige el navegador la miniatura.
const pixels: Record<NonNullable<typeof props.size>, string> = { xs: '20px', sm: '32px', md: '40px', lg: '56px', xl: '80px' };

const frameClass = computed(() => {
  if (props.bare) return url.value ? '' : 'rounded-full ring-1 ring-current/50';
  if (props.shape === 'tile') return 'overflow-hidden rounded-2xl bg-surface ring-1 ring-line shadow-card';
  return 'overflow-hidden rounded-full bg-surface-2 ring-1 ring-line';
});
// En la tesela el margen va en proporción al lado, para que el escudo respire igual a cualquier tamaño.
const imageClass = computed(() => {
  if (props.bare) return '';
  return props.shape === 'tile' ? 'p-[10%]' : 'p-0.5';
});
</script>

<template>
  <ZoomableImage
    :src="url"
    kind="crest"
    :name="name"
    :zoomable="zoomable"
    class="inline-flex shrink-0 items-center justify-center"
    :class="[sizeClasses[size], frameClass]"
    :title="decorative ? undefined : name"
  >
    <img
      v-if="url"
      :src="imgSrc ?? undefined"
      :srcset="srcset"
      :sizes="srcset ? pixels[size] : undefined"
      :alt="decorative ? '' : name"
      class="h-full w-full object-contain"
      :class="imageClass"
      loading="lazy"
      @error="failed = true"
    />
    <span v-else class="font-display font-bold tracking-wide" :class="bare ? '' : 'text-slate-600'" aria-hidden="true">{{ initials }}</span>
  </ZoomableImage>
</template>
