<script setup lang="ts" generic="T, K extends string, F extends string = never">
import { computed } from 'vue';
import FitBox from '@/components/ui/FitBox.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import { tableSteps, type FitColumn, type SortColumn, type TableSort } from '@/components/ui/table';

/**
 * Tabla que siempre cabe en su ancho: con sitio, tabla; más justa, con menos relleno; y si tampoco cabe, una ficha por
 * fila con el rótulo de cada dato y el orden en «Ordenar por». Las columnas se dicen una vez y de ahí salen la cabecera,
 * los rótulos y el selector; el orden es el `useSort` de quien la usa, que así lo conserva si la tabla se quita y vuelve.
 * Cada celda es un slot con la clave de su columna. Con `class="max-h-…"`, la lista va en su propio scroll.
 */
const props = defineProps<{
  columns: readonly FitColumn<K, F>[];
  sort: TableSort<T, K>;
  rowKey: (row: T) => string;
  /** Para quien no ve la pantalla: qué se ordena («Columna por la que se ordenan los pagos»). */
  label: string;
  rowClass?: (row: T) => string;
}>();
defineSlots<{ [N in K | F]: (cell: { row: T }) => unknown }>();

const sortable = computed(() => props.columns.filter((column): column is SortColumn<K> => !column.fixed));
const options = computed(() => sortable.value.map((column) => ({ value: column.key, label: column.name ?? column.label })));
const kinds = computed(() => Object.fromEntries(sortable.value.flatMap((column) => (column.kind ? [[column.key, column.kind]] : []))) as Partial<Record<K, 'text' | 'date'>>);

const cellClass = (column: FitColumn<K, F>) => [
  column.class,
  column.align === 'right' ? 'text-right group-data-[stacked]/table:text-left' : '',
  column.inline ? 'group-data-[stacked]/table:basis-auto' : 'group-data-[stacked]/table:basis-full',
];
</script>

<template>
  <FitBox :steps="tableSteps" class="group/table overflow-x-hidden rounded-lg border border-slate-200 data-[stacked]:overflow-x-auto">
    <SortPicker
      class="hidden border-b border-slate-200 bg-slate-50 px-3.5 py-2 group-data-[stacked]/table:flex"
      :options="options"
      :sort-key="sort.sortKey.value"
      :sort-desc="sort.sortDesc.value"
      :kinds="kinds"
      :label="label"
      @sort="sort.sortBy"
    />
    <table class="min-w-full text-sm group-data-[stacked]/table:block group-data-[tight]/table:text-xs">
      <thead class="sticky top-0 z-10 bg-slate-50 text-xs text-slate-500 group-data-[stacked]/table:hidden">
        <tr>
          <template v-for="column in columns" :key="column.key">
            <th
              v-if="column.fixed"
              scope="col"
              class="px-3 py-2 uppercase tracking-wide group-data-[tight]/table:px-1.5"
              :class="column.align === 'right' ? 'text-right' : 'text-left'"
            ><span :class="column.hidden ? 'sr-only' : ''">{{ column.label }}</span></th>
            <SortHeader
              v-else
              class="px-3 py-2 group-data-[tight]/table:px-1.5"
              :class="column.align === 'right' ? 'text-right' : 'text-left'"
              :label="column.label"
              :title="column.title"
              v-bind="sort.state(column.key)"
              @sort="sort.sortBy(column.key)"
            />
          </template>
        </tr>
      </thead>
      <!-- El relleno de la ficha (14 px) deja sitio a la zona táctil de 44 px de un icono que acabe en su borde. -->
      <tbody class="divide-y divide-slate-100 group-data-[stacked]/table:block">
        <tr
          v-for="row in sort.sorted.value"
          :key="rowKey(row)"
          class="align-top group-data-[stacked]/table:flex group-data-[stacked]/table:flex-wrap group-data-[stacked]/table:gap-x-4 group-data-[stacked]/table:gap-y-1 group-data-[stacked]/table:p-3.5"
          :class="rowClass?.(row)"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="px-3 py-2 group-data-[stacked]/table:min-w-0 group-data-[stacked]/table:max-w-full group-data-[stacked]/table:whitespace-normal group-data-[stacked]/table:p-0 group-data-[stacked]/table:empty:hidden group-data-[tight]/table:px-1.5"
            :class="cellClass(column)"
          ><span v-if="!column.bare" class="hidden text-xs text-slate-500 group-data-[stacked]/table:inline">{{ column.name ?? column.label }}: </span><slot :name="column.key" :row="row" /></td>
        </tr>
      </tbody>
    </table>
  </FitBox>
</template>
