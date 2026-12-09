<script setup lang="ts">
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import type { JobRunDto, ScrapeRequestDto, ScrapeSourceDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { requestOrigin, sourceTitle, statusClass } from './jobsView';
import type { RequestSortKey, SortState } from './useJobsTables';

/**
 * «Últimas llamadas»: cada petición real a una web externa (ya ordenadas por la página), filtradas por web con
 * `provider` (null = todas).
 */
const props = defineProps<{
  requests: ScrapeRequestDto[];
  sortState: SortState<RequestSortKey>;
  sources: ScrapeSourceDto[];
  runsById: Map<string, JobRunDto>;
  jobTitles: Map<string, string>;
}>();
const emit = defineEmits<{ sort: [key: RequestSortKey] }>();
const provider = defineModel<string | null>('provider', { required: true });

const origin = (request: ScrapeRequestDto) => requestOrigin(request, props.runsById, props.jobTitles);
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
        @update:model-value="provider = $event || null"
      />
    </div>
    <p v-if="!requests.length" class="text-sm text-slate-500">Sin llamadas guardadas.</p>
    <div v-else class="max-h-[32rem] overflow-auto rounded-lg border border-slate-200">
      <table class="min-w-full text-sm">
        <thead class="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="px-3 py-2 text-left" label="Hora" v-bind="sortState('at')" @sort="emit('sort', 'at')" />
            <SortHeader class="px-3 py-2 text-left" label="Web" v-bind="sortState('web')" @sort="emit('sort', 'web')" />
            <SortHeader class="px-3 py-2 text-right" label="Código" title="Código de respuesta" v-bind="sortState('code')" @sort="emit('sort', 'code')" />
            <SortHeader class="px-3 py-2 text-right" label="ms" title="Duración (ms)" v-bind="sortState('ms')" @sort="emit('sort', 'ms')" />
            <SortHeader class="px-3 py-2 text-left" label="Origen" v-bind="sortState('origin')" @sort="emit('sort', 'origin')" />
            <SortHeader class="px-3 py-2 text-left" label="URL" v-bind="sortState('url')" @sort="emit('sort', 'url')" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="request in requests" :key="request.id">
            <td class="px-3 py-1.5 whitespace-nowrap text-xs text-slate-600">{{ formatKickoff(request.at) }}</td>
            <td class="px-3 py-1.5 whitespace-nowrap text-xs">{{ request.provider }}</td>
            <td class="px-3 py-1.5 text-right font-semibold tabular-nums" :class="statusClass(request.statusCode)" :title="request.error ?? undefined">{{ request.statusCode ?? 'Error' }}</td>
            <td class="px-3 py-1.5 text-right tabular-nums text-slate-600">{{ request.durationMs }}</td>
            <td class="px-3 py-1.5 whitespace-nowrap text-xs text-slate-600">{{ origin(request) }}</td>
            <td class="px-3 py-1.5 text-xs text-slate-500"><span class="block max-w-[28rem] [overflow-wrap:anywhere]">{{ request.method }} {{ request.url }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
