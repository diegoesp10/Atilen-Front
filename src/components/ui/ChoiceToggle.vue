<script setup lang="ts" generic="T extends string">
import { computed, ref } from 'vue';
import { useFit } from '@/composables/useFit';
import Badge from '@/components/ui/Badge.vue';
import type { ChoiceOption } from '@/components/ui/choice';

// Elegir una entre pocas opciones (un ajuste, un filtro, el estado de una fila): en fila si caben todas enteras; si no,
// en una rejilla de casillas iguales que pasan su nombre a la línea siguiente. Cada opción es un rótulo: gris sin elegir y
// azul macizo elegido. Nunca se sale ni corta con «…», y todas las opciones siguen a un toque (las pestañas, en cambio, se
// pliegan en un menú).
const props = withDefaults(
  defineProps<{
    options: readonly ChoiceOption<T>[];
    modelValue: T | null;
    label: string;
    size?: 'sm' | 'xs';
    disabled?: boolean;
    busy?: boolean;
    /** Ancho mínimo de cada casilla en rejilla; más ancho cuando algún nombre lleva una palabra larga («Recuperaciones»), para no partirla. */
    minItem?: string;
  }>(),
  { size: 'sm', disabled: false, busy: false, minItem: '5rem' },
);
const emit = defineEmits<{ 'update:modelValue': [value: T] }>();

const root = ref<HTMLElement | null>(null);
useFit(root, [['row'], []]);

// En rejilla, menos relleno lateral: la casilla es estrecha y el nombre tiene que caber.
const itemClass = computed(() => (props.size === 'xs' ? 'py-1 text-xs group-data-[row]/choice:px-3.5' : 'py-1.5 text-sm group-data-[row]/choice:px-4'));

function choose(value: T) {
  if (value !== props.modelValue) emit('update:modelValue', value);
}
</script>

<template>
  <div
    ref="root"
    class="group/choice grid w-full min-w-0 max-w-full grid-cols-[repeat(auto-fit,minmax(min(100%,var(--choice-min)),1fr))] gap-0.5 data-[row]:flex data-[row]:w-fit"
    :style="{ '--choice-min': minItem }"
    role="radiogroup"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      v-busy="busy"
      type="button"
      role="radio"
      :aria-checked="option.value === modelValue"
      :disabled="disabled || option.disabled"
      :title="option.title"
      class="slant-fill flex cursor-pointer flex-wrap items-center justify-center gap-x-2 gap-y-1 break-words px-2.5 text-center font-semibold leading-snug transition-colors pointer-coarse:min-h-tap disabled:cursor-not-allowed group-data-[row]/choice:shrink-0 group-data-[row]/choice:flex-nowrap group-data-[row]/choice:whitespace-nowrap"
      :class="[
        itemClass,
        option.value === modelValue
          ? 'text-white [--slant-fill:var(--color-action)]'
          : 'text-slate-700 [--slant-fill:var(--color-surface-3)] enabled:hover:text-slate-900 enabled:hover:[--slant-fill:var(--color-slate-200)]',
        option.disabled ? 'opacity-50' : '',
      ]"
      @click="choose(option.value)"
    >
      <!-- En rejilla el icono va encima del nombre: al lado, la casilla estrecha partiría la palabra. -->
      <span v-if="option.icon" class="flex min-w-0 flex-col items-center gap-1 group-data-[row]/choice:flex-row group-data-[row]/choice:gap-1.5">
        <Icon :icon="option.icon" class="h-3.5 w-3.5 shrink-0" />
        <span class="min-w-0">{{ option.label }}</span>
      </span>
      <span v-else class="min-w-0">{{ option.label }}</span>
      <span v-if="option.count !== undefined" class="font-figures tabular-nums opacity-80">{{ option.count }}</span>
      <Badge v-if="option.badge" :tone="option.value === modelValue ? 'on' : 'green'">{{ option.badge }}</Badge>
    </button>
  </div>
</template>
