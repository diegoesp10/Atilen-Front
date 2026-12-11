<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue';
import ZoomableImage from '@/components/ui/zoom/ZoomableImage.vue';
import { useAuthImage } from '@/composables/useAuthImage';

// Foto del jugador servida por la API (con la sesión: son de menores); sin foto, sin permiso o si falla, sus iniciales.
// `decorative`: va dentro de un enlace que ya dice quién es (la cabecera), así que no lleva título ni texto alternativo.
// Con foto, al pulsarla se ve en grande (ZoomableImage), también dentro de un enlace o de una fila que se pulsa;
// `zoomable` en false solo donde pulsarla hace otra cosa (los selectores y el botón del menú de la cuenta).
const props = withDefaults(
  defineProps<{ src: string | null | undefined; name: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; decorative?: boolean; zoomable?: boolean }>(),
  { size: 'md', decorative: false, zoomable: true },
);

const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });

// La foto se pide cuando su caja está a punto de verse (useAuthImage).
const frame = ref<InstanceType<typeof ZoomableImage> | null>(null);
const box = computed(() => frame.value?.el ?? null);
const loaded = useAuthImage(toRef(props, 'src'), box);
const url = computed(() => (failed.value ? null : loaded.value));

const initials = computed(() => {
  const words = props.name.split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase() || '?';
});

const sizeClasses: Record<NonNullable<typeof props.size>, string> = {
  xs: 'h-6 w-6 text-2xs',
  sm: 'h-8 w-8 text-2xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-16 w-16 text-base',
  xl: 'h-28 w-28 text-2xl',
};
</script>

<template>
  <ZoomableImage
    ref="frame"
    :src="url"
    kind="photo"
    :name="name"
    :zoomable="zoomable"
    class="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2 ring-1 ring-line"
    :class="sizeClasses[size]"
    :title="decorative ? undefined : name"
  >
    <img v-if="url" :src="url" :alt="decorative ? '' : name" class="h-full w-full object-cover" loading="lazy" @error="failed = true" />
    <span v-else class="font-display font-bold tracking-wide text-slate-500" aria-hidden="true">{{ initials }}</span>
  </ZoomableImage>
</template>
