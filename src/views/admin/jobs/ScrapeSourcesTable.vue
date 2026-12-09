<script setup lang="ts">
import SortHeader from '@/components/ui/SortHeader.vue';
import { pauseLabels } from '@/components/admin/jobs';
import type { ScrapeSourceDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { sourceTitle, usage } from './jobsView';
import type { SortState, SourceSortKey } from './useJobsTables';

/**
 * «Webs externas»: peticiones de la hora y del día frente a su límite, pausas y lo llamado en las últimas 24 h. Las filas
 * llegan ya ordenadas (el orden lo guarda la página, useJobsTables).
 */
defineProps<{ sources: ScrapeSourceDto[]; sortState: SortState<SourceSortKey> }>();
const emit = defineEmits<{ sort: [key: SourceSortKey] }>();
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Webs externas</h2>
    <p class="mb-3 text-xs text-slate-500">Peticiones de la hora y del día frente a su límite (solo las webs de actas lo tienen), pausas por bloqueo y lo llamado en las últimas 24 h.</p>
    <div class="overflow-x-auto rounded-lg border border-slate-200">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="px-3 py-2 text-left" label="Web" v-bind="sortState('web')" @sort="emit('sort', 'web')" />
            <SortHeader class="px-3 py-2 text-left" label="Esta hora" title="Peticiones de esta hora" v-bind="sortState('hour')" @sort="emit('sort', 'hour')" />
            <SortHeader class="px-3 py-2 text-left" label="Hoy (UTC)" title="Peticiones de hoy (UTC)" v-bind="sortState('day')" @sort="emit('sort', 'day')" />
            <SortHeader class="px-3 py-2 text-left" label="Estado" v-bind="sortState('state')" @sort="emit('sort', 'state')" />
            <SortHeader class="px-3 py-2 text-right" label="24 h" title="Llamadas en las últimas 24 h" v-bind="sortState('last24h')" @sort="emit('sort', 'last24h')" />
            <SortHeader class="px-3 py-2 text-right" label="Última llamada" v-bind="sortState('last')" @sort="emit('sort', 'last')" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="source in sources" :key="source.provider">
            <td class="px-3 py-2 font-medium whitespace-nowrap text-slate-800">{{ sourceTitle(source) }}</td>
            <td class="px-3 py-2">
              <template v-if="source.maxPerHour">
                <span class="tabular-nums">{{ source.hourRequests }}/{{ source.maxPerHour }}</span>
                <div class="mt-1 h-1 w-24 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-accent-400" :style="{ width: `${usage(source.hourRequests, source.maxPerHour)}%` }" /></div>
              </template>
              <span v-else class="text-slate-400">Sin límite</span>
            </td>
            <td class="px-3 py-2">
              <template v-if="source.maxPerDay">
                <span class="tabular-nums">{{ source.dayRequests }}/{{ source.maxPerDay }}</span>
                <div class="mt-1 h-1 w-24 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-accent-400" :style="{ width: `${usage(source.dayRequests, source.maxPerDay)}%` }" /></div>
              </template>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td class="px-3 py-2 text-xs whitespace-nowrap">
              <span v-if="source.pausedUntil" class="font-semibold" :class="source.pauseKind === 'blocked' ? 'text-danger' : 'text-warning'" :title="source.pauseReason ?? undefined">
                {{ source.pauseKind ? pauseLabels[source.pauseKind] : 'En pausa' }} hasta {{ formatKickoff(source.pausedUntil) }}
              </span>
              <span v-else-if="source.nextRequestAt" class="text-slate-600">Siguiente desde {{ formatKickoff(source.nextRequestAt) }}</span>
              <span v-else class="text-success">Disponible</span>
            </td>
            <td class="px-3 py-2 text-right tabular-nums">{{ source.last24h }}<span v-if="source.failed24h" class="text-danger"> ({{ source.failed24h }} fallos)</span></td>
            <td class="px-3 py-2 text-right text-xs whitespace-nowrap text-slate-600">{{ source.lastRequestAt ? formatKickoff(source.lastRequestAt) : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
