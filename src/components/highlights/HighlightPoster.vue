<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { api } from '@/api';
import type { HighlightDto } from '@/types/highlights';

/**
 * Portada de una jugada: el fotograma central del recorte, que se pide con la sesión (un <img> no puede mandar el token) y
 * el navegador guarda un día. Mientras no hay portada (se está recortando) o si no carga, queda el fondo con el icono.
 */
const props = defineProps<{ highlight: Pick<HighlightDto, 'id' | 'hasPoster' | 'title'> }>();

const url = ref<string | null>(null);

function release() {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
}

let request = 0;
watch(() => [props.highlight.id, props.highlight.hasPoster] as const, async ([id, hasPoster]) => {
  const mine = ++request;
  release();
  if (!hasPoster) return;
  try {
    const blob = await api.highlights.poster(id);
    if (mine === request) url.value = URL.createObjectURL(blob);
  } catch {
    /* se queda el fondo */
  }
}, { immediate: true });

onBeforeUnmount(() => {
  request++;
  release();
});
</script>

<template>
  <div class="relative aspect-video overflow-hidden bg-black">
    <img v-if="url" :src="url" :alt="`Portada de «${highlight.title}»`" class="h-full w-full object-cover" loading="lazy" decoding="async" />
    <div v-else class="flex h-full w-full items-center justify-center text-white/40" aria-hidden="true">
      <Icon icon="film" class="h-8 w-8" />
    </div>
    <slot />
  </div>
</template>
