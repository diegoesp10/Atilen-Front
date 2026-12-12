<script setup lang="ts" generic="K extends string">
import { computed } from 'vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';

/**
 * «Ordenar por» de una tabla que, por no caber, se ve en fichas (FitBox en `stacked`): ahí no hay cabeceras que pulsar,
 * así que la columna se elige en un desplegable y la flecha le da la vuelta. Va con el mismo `useSort` que las cabeceras.
 */
const props = defineProps<{
  options: SelectOption[];
  sortKey: K;
  sortDesc: boolean;
  /** Para quien no ve la pantalla: qué se ordena («Columna por la que se ordenan los pases»). */
  label: string;
  /** Cómo se lee el sentido de cada columna: texto (de la A a la Z) o fecha (más recientes primero); el resto, cifras. */
  kinds?: Partial<Record<K, 'text' | 'date'>>;
  /** El sentido con palabras propias de una columna, de menor a mayor y al revés («Como en el acta: titulares primero»). */
  directions?: Partial<Record<K, readonly [asc: string, desc: string]>>;
}>();
const emit = defineEmits<{ sort: [key: K] }>();

const direction = computed(() => {
  const own = props.directions?.[props.sortKey];
  if (own) return props.sortDesc ? own[1] : own[0];
  const kind = props.kinds?.[props.sortKey];
  if (kind === 'text') return props.sortDesc ? 'De la Z a la A' : 'De la A a la Z';
  if (kind === 'date') return props.sortDesc ? 'Más recientes primero' : 'Más antiguos primero';
  return props.sortDesc ? 'De mayor a menor' : 'De menor a mayor';
});
</script>

<template>
  <!-- El desplegable y su botón no se separan: si no caben junto al rótulo, bajan los dos a otra línea, y la columna se lee
       entera en vez de acabar en «…». -->
  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
    <span class="shrink-0 text-xs text-slate-500">Ordenar por</span>
    <div class="flex min-w-0 flex-1 basis-44 items-center gap-2">
      <SearchSelect
        class="min-w-0 flex-1"
        size="sm"
        :searchable="false"
        :model-value="sortKey"
        :options="options"
        :aria-label="label"
        @update:model-value="(key) => { if (key !== null && key !== sortKey) emit('sort', key as K); }"
      />
      <button
        type="button"
        class="btn-ghost shrink-0 px-2 py-1"
        :title="`${direction}: pulsa para darle la vuelta`"
        :aria-label="`${direction}: darle la vuelta al orden`"
        @click="emit('sort', sortKey)"
      >
        <Icon :icon="sortDesc ? 'arrow-down-wide-short' : 'arrow-up-short-wide'" class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
