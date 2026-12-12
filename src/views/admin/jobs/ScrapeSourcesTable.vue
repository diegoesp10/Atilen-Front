<script setup lang="ts">
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn, TableSort } from '@/components/ui/table';
import { pauseLabels } from '@/components/admin/jobs';
import type { ScrapeSourceDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { sourceTitle, usage } from './jobsView';
import type { SourceSortKey } from './useJobsTables';

/**
 * «Webs externas»: peticiones de la hora y del día frente a su límite, pausas y lo llamado en las últimas 24 h. El orden
 * lo guarda la página (useJobsTables).
 */
defineProps<{ sort: TableSort<ScrapeSourceDto, SourceSortKey> }>();

const columns: FitColumn<SourceSortKey>[] = [
  { key: 'web', label: 'Web', kind: 'text', bare: true, class: 'font-medium text-slate-800' },
  { key: 'hour', label: 'Esta hora', title: 'Peticiones de esta hora', inline: true },
  { key: 'day', label: 'Hoy (UTC)', title: 'Peticiones de hoy (UTC)', inline: true },
  { key: 'state', label: 'Estado', kind: 'text', class: 'text-xs' },
  { key: 'last24h', label: '24 h', name: 'Últimas 24 h', title: 'Llamadas en las últimas 24 h', align: 'right', inline: true, class: 'tabular-nums' },
  { key: 'last', label: 'Última llamada', kind: 'date', align: 'right', inline: true, class: 'text-xs whitespace-nowrap text-slate-600' },
];
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Webs externas</h2>
    <p class="mb-3 text-xs text-slate-500">Peticiones de la hora y del día frente a su límite (solo las webs de actas lo tienen), pausas por bloqueo y lo llamado en las últimas 24 h.</p>
    <FitTable :columns="columns" :sort="sort" :row-key="(source) => source.provider" label="Columna por la que se ordenan las webs">
      <template #web="{ row }">{{ sourceTitle(row) }}</template>
      <template #hour="{ row }">
        <template v-if="row.maxPerHour">
          <span class="tabular-nums">{{ row.hourRequests }}/{{ row.maxPerHour }}</span>
          <div class="mt-1 h-1 w-24 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-accent-400" :style="{ width: `${usage(row.hourRequests, row.maxPerHour)}%` }" /></div>
        </template>
        <span v-else class="text-slate-400">Sin límite</span>
      </template>
      <template #day="{ row }">
        <template v-if="row.maxPerDay">
          <span class="tabular-nums">{{ row.dayRequests }}/{{ row.maxPerDay }}</span>
          <div class="mt-1 h-1 w-24 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-accent-400" :style="{ width: `${usage(row.dayRequests, row.maxPerDay)}%` }" /></div>
        </template>
        <span v-else class="text-slate-400">—</span>
      </template>
      <template #state="{ row }">
        <span v-if="row.pausedUntil" class="font-semibold" :class="row.pauseKind === 'blocked' ? 'text-danger' : 'text-warning'" :title="row.pauseReason ?? undefined">
          {{ row.pauseKind ? pauseLabels[row.pauseKind] : 'En pausa' }} hasta {{ formatKickoff(row.pausedUntil) }}
        </span>
        <span v-else-if="row.nextRequestAt" class="text-slate-600">Siguiente desde {{ formatKickoff(row.nextRequestAt) }}</span>
        <span v-else class="text-success">Disponible</span>
      </template>
      <template #last24h="{ row }">{{ row.last24h }}<span v-if="row.failed24h" class="text-danger"> ({{ row.failed24h }} fallos)</span></template>
      <template #last="{ row }">{{ row.lastRequestAt ? formatKickoff(row.lastRequestAt) : '—' }}</template>
    </FitTable>
  </section>
</template>
