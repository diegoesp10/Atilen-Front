<script setup lang="ts">
import type { JobDto, JobEventDto, SheetQueueDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import JobEventRow from './JobEventRow.vue';
import { pauseIconTone, pct, ringClass, type SheetState } from './liveDownloads';

/**
 * Resumen de las actas pedidas a la federación (asturfutbol.es): en qué está la cola, lo terminado, los límites de
 * peticiones, cuándo terminaría y lo último de la pasada en segundo plano.
 */
defineProps<{
  sheets: SheetQueueDto;
  sheetsJob: JobDto | null;
  sheetsFeed: JobEventDto[];
  sheetState: SheetState | null;
  paused: string | null;
  sheetTotal: number;
  sheetFinished: number;
  highlighted: boolean;
}>();
</script>

<template>
  <section id="live-official-sheets" class="card scroll-mt-24 transition" :class="ringClass(highlighted)">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="eyebrow">Actas · asturfutbol.es</p>
        <h2 class="mt-1 flex items-center gap-2 text-lg font-bold text-slate-900">
          <Icon v-if="paused" :icon="sheets.pauseKind === 'rest' ? 'mug-hot' : 'pause'" class="h-4 w-4" :class="pauseIconTone[sheetState?.tone ?? 'slate']" />
          <span v-else-if="sheets.downloading" class="busy-spinner h-4 w-4 text-brand-500" aria-hidden="true" />
          <Icon v-else-if="sheets.pending" icon="hourglass-half" class="h-4 w-4 text-warning" />
          <Icon v-else icon="file-lines" class="h-4 w-4 text-slate-400" />
          {{ sheetState?.title }}
        </h2>
        <p class="text-sm text-slate-500">{{ sheetState?.text }}</p>
      </div>
      <div v-if="sheetTotal" class="shrink-0 sm:text-right">
        <p class="font-figures text-2xl font-extrabold tabular-nums text-slate-900">{{ sheetFinished }}<span class="text-sm font-medium text-slate-500">/{{ sheetTotal }}</span></p>
        <p class="text-xs text-slate-500">actas terminadas</p>
      </div>
    </div>

    <p v-if="sheetsJob?.running && sheetsJob.progress?.total" class="mt-3 text-xs text-slate-600">
      <span class="busy-spinner mr-1 h-3 w-3 text-brand-500" aria-hidden="true" />{{ sheetsJob.progress.current ?? 'Pasada de actas' }} · {{ sheetsJob.progress.done }}/{{ sheetsJob.progress.total }}
    </p>

    <div v-if="sheetTotal" class="mt-4 flex h-2 overflow-hidden rounded-full bg-surface-3">
      <div class="h-full bg-success transition-[width] duration-700" :style="{ width: `${pct(sheets.done, sheetTotal)}%` }" />
      <div class="h-full bg-warning/50 transition-[width] duration-700" :style="{ width: `${pct(sheets.provisional ?? 0, sheetTotal)}%` }" />
      <div class="h-full bg-warning transition-[width] duration-700" :style="{ width: `${pct(sheets.missing, sheetTotal)}%` }" />
      <div class="h-full bg-danger transition-[width] duration-700" :style="{ width: `${pct(sheets.failed, sheetTotal)}%` }" />
      <div class="h-full animate-pulse bg-brand-500 transition-[width] duration-700" :style="{ width: `${pct(sheets.downloading, sheetTotal)}%` }" />
    </div>

    <dl class="mt-4 grid grid-cols-2 gap-3 text-xs">
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-slate-500">Peticiones esta hora</dt>
        <dd class="mt-1">
          <span class="font-semibold text-slate-900">{{ sheets.hourRequests }} / {{ sheets.maxPerHour }}</span>
          <div class="mt-1 h-1 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-brand-500" :style="{ width: `${pct(sheets.hourRequests, sheets.maxPerHour)}%` }" /></div>
        </dd>
      </div>
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-slate-500">Peticiones hoy (UTC)</dt>
        <template v-if="sheets.maxPerDay > 0">
          <dd class="mt-1">
            <span class="font-semibold text-slate-900">{{ sheets.dayRequests }} / {{ sheets.maxPerDay }}</span>
            <div class="mt-1 h-1 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-brand-500" :style="{ width: `${pct(sheets.dayRequests, sheets.maxPerDay)}%` }" /></div>
          </dd>
        </template>
        <template v-else>
          <dd class="mt-1">
            <span class="font-semibold text-slate-900">{{ sheets.dayRequests }}</span>
            <p class="mt-0.5 text-2xs text-slate-500">Sin tope diario</p>
          </dd>
        </template>
      </div>
      <div v-if="sheets.maxPerBurst" class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-slate-500">Tanda en curso</dt>
        <dd class="mt-1">
          <span class="font-semibold text-slate-900">{{ sheets.burstRequests }} / {{ sheets.maxPerBurst }}</span>
          <div class="mt-1 h-1 overflow-hidden rounded-full bg-surface-3"><div class="h-full bg-brand-500" :style="{ width: `${pct(sheets.burstRequests, sheets.maxPerBurst)}%` }" /></div>
          <p class="mt-0.5 text-2xs text-slate-500">Luego descansa y sigue con sesión nueva</p>
        </dd>
      </div>
      <div class="rounded-lg bg-surface-2 px-3 py-2" :class="{ 'col-span-2': !sheets.maxPerBurst }">
        <dt class="text-slate-500">Terminaría hacia</dt>
        <dd class="mt-1">
          <span class="font-semibold text-slate-900">{{ sheets.estimatedFinishAt ? formatKickoff(sheets.estimatedFinishAt) : '—' }}</span>
          <p v-if="sheets.requestsNeeded" class="mt-0.5 text-2xs text-slate-500">≈ {{ sheets.requestsNeeded }} peticiones</p>
        </dd>
      </div>
    </dl>

    <!-- La pasada en segundo plano no pasa por la cola: aquí se ve cada acta que el árbitro aún no ha cerrado y cada
         una que acaba de cerrar. -->
    <details v-if="sheetsFeed.length" class="mt-3 text-xs">
      <summary class="cursor-pointer text-slate-600">Lo último de la pasada en segundo plano ({{ sheetsFeed.length }})</summary>
      <ul class="mt-2 max-h-64 divide-y divide-line overflow-y-auto pr-1">
        <JobEventRow v-for="event in sheetsFeed" :key="event.id" :event="event" dense />
      </ul>
    </details>
  </section>
</template>
