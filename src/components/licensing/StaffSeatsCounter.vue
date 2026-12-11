<script setup lang="ts">
import { computed } from 'vue';

/**
 * Las licencias de técnico del club de un vistazo: «4/10» en grande, cuántas quedan y una casilla por plaza (con muchas
 * plazas, una barra). Sin plazas libres se pinta de aviso y, con más nombrados que plazas, de error.
 */
const props = defineProps<{ used: number; limit: number }>();

// Hasta 30 plazas, una casilla por cada una; con más no se distinguirían.
const MAX_SLOTS = 30;
const remaining = computed(() => props.limit - props.used);
const slots = computed(() => (props.limit > 0 && props.limit <= MAX_SLOTS ? Array.from({ length: props.limit }, (_, i) => i < props.used) : null));
const fill = computed(() => (props.limit > 0 ? Math.min(100, (props.used / props.limit) * 100) : 0));
const state = computed(() => (remaining.value < 0 ? 'over' : remaining.value === 0 ? 'full' : 'free'));
const remainingLabel = computed(() => {
  if (remaining.value < 0) return `${-remaining.value} por encima de tus plazas`;
  if (remaining.value === 0) return 'Sin plazas libres';
  return remaining.value === 1 ? 'Te queda 1 plaza' : `Te quedan ${remaining.value} plazas`;
});
const tone = { free: 'text-success-strong', full: 'text-warning-strong', over: 'text-danger' } as const;
const usedTone = { free: 'bg-brand-500', full: 'bg-warning', over: 'bg-danger' } as const;
</script>

<template>
  <div class="min-w-0 rounded-xl border border-line bg-surface-2/40 p-3" data-testid="staff-seats">
    <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
      <Icon icon="user-group" class="h-3.5 w-3.5" />Técnicos en la licencia
    </p>
    <p class="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span class="font-figures text-3xl font-extrabold leading-none text-slate-900" :aria-label="`${used} de ${limit} técnicos nombrados`">
        {{ used }}<span class="text-xl text-slate-400">/{{ limit }}</span>
      </span>
      <span class="text-sm font-semibold" :class="tone[state]">{{ remainingLabel }}</span>
    </p>
    <div v-if="slots" class="mt-2.5 flex gap-1" aria-hidden="true">
      <span v-for="(taken, index) in slots" :key="index" class="h-2 min-w-0 flex-1 rounded-full" :class="taken ? usedTone[state] : 'bg-surface-3'" />
    </div>
    <div v-else class="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
      <div class="h-full rounded-full" :class="usedTone[state]" :style="{ width: `${fill}%` }" />
    </div>
  </div>
</template>
