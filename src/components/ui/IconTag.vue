<script setup lang="ts">
import { tagTones, type TagTone } from '@/components/ui/tag';

/**
 * El icono que encabeza una tarjeta, una ventana o una fila (o el número de un paso, en el hueco), sobre color macizo y
 * con el corte de los rótulos. Es de adorno: lo que significa va escrito al lado.
 */
withDefaults(defineProps<{ icon?: string; tone?: TagTone; size?: 'xs' | 'sm' | 'md' | 'lg' }>(), { icon: undefined, tone: 'blue', size: 'md' });

const sizes = {
  xs: { box: 'h-6 w-7 text-xs', icon: 'h-3 w-3' },
  sm: { box: 'h-7 w-8 text-sm', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-9 w-11 text-base', icon: 'h-4 w-4' },
  lg: { box: 'h-12 w-15 text-lg', icon: 'h-5 w-5' },
} as const;
</script>

<template>
  <span class="slant grid shrink-0 place-items-center font-figures font-bold leading-none" :class="[sizes[size].box, tagTones[tone]]">
    <slot><Icon v-if="icon" :icon="icon" :class="sizes[size].icon" aria-hidden="true" /></slot>
  </span>
</template>
