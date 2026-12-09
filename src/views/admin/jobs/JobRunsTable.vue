<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import JobRunErrors from '@/components/admin/JobRunErrors.vue';
import { runDuration as duration, runStatusLabels as statusLabels, runTone } from '@/components/admin/jobs';
import type { JobRunDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import type { RunSortKey, SortState } from './useJobsTables';

/**
 * «Ejecuciones»: las guardadas (ya ordenadas por la página), con sus errores y el aviso de los pendientes de revisar,
 * que se pueden marcar todos como vistos.
 */
defineProps<{
  runs: JobRunDto[];
  sortState: SortState<RunSortKey>;
  jobTitles: Map<string, string>;
  pendingRuns: JobRunDto[];
  markingAll: boolean;
  token: string;
  reload: () => Promise<void>;
}>();
const emit = defineEmits<{ sort: [key: RunSortKey]; markAllSeen: []; unauthorized: [] }>();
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
      <button v-if="pendingRuns.length" type="button" class="btn-secondary btn-sm" v-busy="markingAll" :disabled="markingAll" @click="emit('markAllSeen')">
        <Icon icon="eye" class="h-3 w-3" /> {{ pendingRuns.length === 1 ? 'Marcar la pendiente como vista' : `Marcar las ${pendingRuns.length} como vistas` }}
      </button>
    </div>
    <p v-if="!runs.length" class="text-sm text-slate-500">Todavía no hay ejecuciones guardadas.</p>
    <!-- Unas 15 ejecuciones a la vista (el resumen ocupa como mucho dos líneas; entero, al pasar el ratón); el resto, con
         scroll y la cabecera fija, como en «Últimas llamadas». -->
    <div v-else class="max-h-[62rem] overflow-auto rounded-lg border border-slate-200">
      <table class="min-w-full text-sm">
        <thead class="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="px-3 py-2 text-left" label="Inicio" v-bind="sortState('started')" @sort="emit('sort', 'started')" />
            <SortHeader class="px-3 py-2 text-left" label="Trabajo" v-bind="sortState('job')" @sort="emit('sort', 'job')" />
            <SortHeader class="px-3 py-2 text-left" label="Estado" v-bind="sortState('status')" @sort="emit('sort', 'status')" />
            <SortHeader class="px-3 py-2 text-right" label="Duración" v-bind="sortState('duration')" @sort="emit('sort', 'duration')" />
            <SortHeader class="px-3 py-2 text-right" label="Llamadas" v-bind="sortState('requests')" @sort="emit('sort', 'requests')" />
            <SortHeader class="px-3 py-2 text-left" label="Resumen" v-bind="sortState('summary')" @sort="emit('sort', 'summary')" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="run in runs" :key="run.id">
            <td class="px-3 py-2 whitespace-nowrap text-slate-700">{{ formatKickoff(run.startedAt) }}</td>
            <td class="px-3 py-2 whitespace-nowrap">{{ jobTitles.get(run.job) ?? run.job }}<span class="text-xs text-slate-500"> · {{ run.manual ? 'a mano' : 'automática' }}{{ run.environment ? ` · ${run.environment}` : '' }}</span></td>
            <td class="px-3 py-2"><Badge :tone="runTone(run)">{{ statusLabels[run.status] }}</Badge></td>
            <td class="px-3 py-2 text-right tabular-nums whitespace-nowrap">{{ duration(run) }}</td>
            <td class="px-3 py-2 text-right tabular-nums">{{ run.requests }}</td>
            <td class="min-w-80 max-w-xl px-3 py-2 text-xs text-slate-600">
              <span v-if="run.scope" class="block break-words font-medium text-slate-700">{{ run.scope }}</span>
              <span class="block break-words">{{ run.summary ?? '—' }}</span>
              <JobRunErrors
                :run="run"
                :title="jobTitles.get(run.job) ?? run.job"
                :token="token"
                :reload="reload"
                class="mt-1"
                @unauthorized="emit('unauthorized')"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
