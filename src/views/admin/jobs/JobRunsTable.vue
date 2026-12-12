<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn, TableSort } from '@/components/ui/table';
import JobRunErrors from '@/components/admin/JobRunErrors.vue';
import { runDuration as duration, runStatusLabels as statusLabels, runTone } from '@/components/admin/jobs';
import type { JobRunDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import type { RunSortKey } from './useJobsTables';

/**
 * «Ejecuciones»: las guardadas, con sus errores y el aviso de los pendientes de revisar, que se pueden marcar todos como
 * vistos. El orden lo guarda la página (useJobsTables).
 */
defineProps<{
  sort: TableSort<JobRunDto, RunSortKey>;
  jobTitles: Map<string, string>;
  pendingRuns: JobRunDto[];
  markingAll: boolean;
  token: string;
  reload: () => Promise<void>;
}>();
const emit = defineEmits<{ markAllSeen: []; unauthorized: [] }>();

const columns: FitColumn<RunSortKey>[] = [
  { key: 'started', label: 'Inicio', kind: 'date', bare: true, inline: true, class: 'whitespace-nowrap text-slate-700' },
  { key: 'job', label: 'Trabajo', kind: 'text', bare: true, class: 'min-w-40' },
  { key: 'status', label: 'Estado', kind: 'text', bare: true, inline: true },
  { key: 'duration', label: 'Duración', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap' },
  { key: 'requests', label: 'Llamadas', align: 'right', inline: true, class: 'tabular-nums' },
  { key: 'summary', label: 'Resumen', kind: 'text', bare: true, class: 'min-w-64 text-xs text-slate-600' },
];
</script>

<template>
  <section class="card">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div class="min-w-0">
        <h2 class="font-semibold text-slate-900">Ejecuciones</h2>
        <p v-if="pendingRuns.length" class="text-xs text-slate-500">
          {{ pendingRuns.length === 1 ? 'Una ejecución' : `${pendingRuns.length} ejecuciones` }} con errores sin revisar: ábrelos para
          marcarlos como vistos o solucionados, o para borrar la ejecución.
        </p>
        <p v-else class="text-xs text-slate-500">Ningún error sin revisar.</p>
      </div>
      <button v-if="pendingRuns.length" v-busy="markingAll" type="button" class="btn-secondary btn-sm" :disabled="markingAll" @click="emit('markAllSeen')">
        <Icon icon="eye" class="h-3 w-3" /> {{ pendingRuns.length === 1 ? 'Marcar la pendiente como vista' : `Marcar las ${pendingRuns.length} como vistas` }}
      </button>
    </div>
    <p v-if="!sort.sorted.value.length" class="text-sm text-slate-500">Todavía no hay ejecuciones guardadas.</p>
    <!-- Unas 15 ejecuciones a la vista (en el móvil, sin llenar la pantalla, para poder seguir bajando); el resto, con
         scroll y la cabecera fija, como en «Últimas llamadas». -->
    <FitTable
      v-else
      :columns="columns"
      :sort="sort"
      :row-key="(run) => run.id"
      label="Columna por la que se ordenan las ejecuciones"
      class="max-h-[min(62rem,80dvh)] lg:max-h-[62rem]"
    >
      <template #started="{ row }">{{ formatKickoff(row.startedAt) }}</template>
      <template #job="{ row }">{{ jobTitles.get(row.job) ?? row.job }}<span class="text-xs text-slate-500"> · {{ row.manual ? 'a mano' : 'automática' }}{{ row.environment ? ` · ${row.environment}` : '' }}</span></template>
      <template #status="{ row }"><Badge :tone="runTone(row)">{{ statusLabels[row.status] }}</Badge></template>
      <template #duration="{ row }">{{ duration(row) }}</template>
      <template #requests="{ row }">{{ row.requests }}</template>
      <template #summary="{ row }">
        <span v-if="row.scope" class="block break-words font-medium text-slate-700">{{ row.scope }}</span>
        <span class="block break-words">{{ row.summary ?? '—' }}</span>
        <JobRunErrors
          :run="row"
          :title="jobTitles.get(row.job) ?? row.job"
          :token="token"
          :reload="reload"
          class="mt-1"
          @unauthorized="emit('unauthorized')"
        />
      </template>
    </FitTable>
  </section>
</template>
