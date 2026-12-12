<script setup lang="ts">
import { computed } from 'vue';
import { ratingColor, textOnColor } from '@/charts/theme';
import { tagTones } from '@/components/ui/tag';

// emptyTitle: por qué no hay nota. Casi siempre porque no jugó; en el acta interna, también porque aún no hay resultado.
const props = withDefaults(defineProps<{ rating: number | null | undefined; size?: 'sm' | 'md' | 'lg'; emptyTitle?: string }>(), {
  size: 'md',
  emptyTitle: 'Sin nota (no jugó)',
});

const text = computed(() =>
  props.rating === null || props.rating === undefined
    ? '—'
    : props.rating.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
);

const sizes = { sm: 'min-w-9 py-1 text-xs', md: 'min-w-11 py-1 text-sm', lg: 'min-w-16 py-1.5 text-xl' };
</script>

<template>
  <span
    class="tag-figure"
    :class="[sizes[size], rating === null || rating === undefined ? tagTones.plain : '']"
    :style="rating === null || rating === undefined ? undefined : { backgroundColor: ratingColor(rating), color: textOnColor(ratingColor(rating)) }"
    :title="rating === null || rating === undefined ? emptyTitle : 'Nota calculada con los datos del acta'"
  >
    {{ text }}
  </span>
</template>
