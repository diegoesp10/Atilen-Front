<script setup lang="ts">
import { computed } from 'vue';

/**
 * Un filtro que se pulsa («Todas», «Primera RFEF»…), con el mismo corte en diagonal que los marcadores: gris sin elegir y
 * azul macizo elegido (`tone="amber"`, si lo elegido pide cuidado). `radio`, cuando del grupo solo vale uno; sin `active`
 * es una acción suelta (añadir una propuesta), no algo que se queda elegido.
 */
const props = withDefaults(defineProps<{ active?: boolean | null; radio?: boolean; tone?: 'action' | 'amber'; size?: 'xs' | 'sm' }>(), {
  active: null,
  radio: false,
  tone: 'action',
  size: 'xs',
});

const state = computed(() => {
  if (props.active === null) return {};
  return props.radio ? { role: 'radio', 'aria-checked': props.active } : { 'aria-pressed': props.active };
});
const look = computed(() => {
  if (!props.active) return 'text-slate-700 [--slant-fill:var(--color-surface-3)] enabled:hover:text-slate-900 enabled:hover:[--slant-fill:var(--color-slate-200)]';
  return props.tone === 'amber' ? 'text-on-warning [--slant-fill:var(--color-warning-solid)]' : 'text-white [--slant-fill:var(--color-action)]';
});
</script>

<template>
  <button
    type="button"
    v-bind="state"
    class="slant-fill inline-flex max-w-full cursor-pointer items-center justify-center gap-1.5 px-3.5 py-1 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 pointer-coarse:min-h-tap disabled:cursor-not-allowed disabled:opacity-50"
    :class="[size === 'xs' ? 'text-xs' : 'text-sm', look]"
  >
    <slot />
  </button>
</template>
