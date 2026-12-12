<script setup lang="ts">
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn, TableSort } from '@/components/ui/table';
import type { JobRunDto, ScrapeRequestDto, ScrapeSourceDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { requestOrigin, sourceTitle, statusClass } from './jobsView';
import type { RequestSortKey } from './useJobsTables';

/**
 * «Últimas llamadas»: cada petición real a una web externa, filtradas por web con `provider` (null = todas). El orden lo
 * guarda la página (useJobsTables).
 */
const props = defineProps<{
  sort: TableSort<ScrapeRequestDto, RequestSortKey>;
  sources: ScrapeSourceDto[];
  runsById: Map<string, JobRunDto>;
  jobTitles: Map<string, string>;
}>();
const provider = defineModel<string | null>('provider', { required: true });

const origin = (request: ScrapeRequestDto) => requestOrigin(request, props.runsById, props.jobTitles);

const columns: FitColumn<RequestSortKey>[] = [
  { key: 'at', label: 'Hora', kind: 'date', bare: true, inline: true, class: 'text-xs whitespace-nowrap text-slate-600' },
  { key: 'web', label: 'Web', kind: 'text', bare: true, inline: true, class: 'text-xs whitespace-nowrap' },
  { key: 'code', label: 'Código', title: 'Código de respuesta', align: 'right', inline: true, class: 'font-semibold tabular-nums' },
  { key: 'ms', label: 'ms', name: 'Duración (ms)', title: 'Duración (ms)', align: 'right', inline: true, class: 'tabular-nums text-slate-600' },
  { key: 'origin', label: 'Origen', kind: 'text', class: 'text-xs text-slate-600' },
  { key: 'url', label: 'URL', kind: 'text', bare: true, class: 'min-w-56 text-xs text-slate-500' },
];
</script>

<template>
  <section class="card">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-semibold text-slate-900">Últimas llamadas</h2>
        <p class="text-xs text-slate-500">Cada petición real a una web externa (lo servido desde la caché no aparece). Se guardan 30 días.</p>
      </div>
      <ChoiceToggle
        :options="[{ value: '', label: 'Todas' }, ...sources.map((source) => ({ value: source.provider, label: sourceTitle(source) }))]"
        :model-value="provider ?? ''"
        label="Qué web"
        size="xs"
        min-item="9rem"
        @update:model-value="provider = $event || null"
      />
    </div>
    <p v-if="!sort.sorted.value.length" class="text-sm text-slate-500">Sin llamadas guardadas.</p>
    <FitTable
      v-else
      :columns="columns"
      :sort="sort"
      :row-key="(request) => String(request.id)"
      label="Columna por la que se ordenan las llamadas"
      class="max-h-[min(32rem,80dvh)]"
    >
      <template #at="{ row }">{{ formatKickoff(row.at) }}</template>
      <template #web="{ row }">{{ row.provider }}</template>
      <template #code="{ row }"><span :class="statusClass(row.statusCode)" :title="row.error ?? undefined">{{ row.statusCode ?? 'Error' }}</span></template>
      <template #ms="{ row }">{{ row.durationMs }}</template>
      <template #origin="{ row }">{{ origin(row) }}</template>
      <template #url="{ row }"><span class="block max-w-[28rem] [overflow-wrap:anywhere]">{{ row.method }} {{ row.url }}</span></template>
    </FitTable>
  </section>
</template>
