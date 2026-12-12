<script setup lang="ts">
import { computed } from 'vue';
import type { SyncLiveDto } from '@/types/api';
import { formatTime } from '@/utils/format';
import { elapsed, pct, ringClass } from './liveDownloads';

/** Resumen de la descarga de los datos de las ligas (futbolasturiano.es): en qué va, cuánto lleva y sus errores. */
const props = defineProps<{ football: SyncLiveDto; now: number; highlighted: boolean }>();

const leaguesDone = computed(() => props.football.leagues.filter((l) => l.status === 'done').length);
</script>

<template>
  <section id="live-football-data" class="card relative scroll-mt-24 overflow-hidden transition" :class="ringClass(highlighted)">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="eyebrow">Datos de las ligas · futbolasturiano.es</p>
        <h2 class="mt-1 flex items-center gap-2 text-lg font-bold text-slate-900">
          <span v-if="football.running" class="relative flex h-3 w-3"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" /><span class="relative inline-flex h-3 w-3 rounded-full bg-brand-500" /></span>
          {{ football.running ? 'Descargando' : football.finishedAt ? 'Última descarga' : 'Sin descargas desde que arrancó la API' }}
        </h2>
        <p v-if="football.scope" class="text-sm text-slate-500">{{ football.scope }}</p>
      </div>
      <div class="shrink-0 text-xs text-slate-500 sm:text-right">
        <p v-if="football.startedAt">{{ football.running ? 'En marcha' : 'Duró' }} {{ elapsed(football.startedAt, now, football.finishedAt) }}</p>
        <p v-if="football.finishedAt">Terminó {{ formatTime(football.finishedAt) }}</p>
      </div>
    </div>
    <div v-if="football.total > 0" class="mt-4">
      <div class="mb-1 flex justify-between gap-3 text-xs text-slate-600">
        <span class="min-w-0 break-words">{{ football.running ? football.current ?? 'Preparando…' : football.summary }}</span>
        <span class="shrink-0 tabular-nums">{{ leaguesDone }}/{{ football.total }} ligas</span>
      </div>
      <div class="h-2 overflow-hidden rounded-full bg-surface-3">
        <div class="h-full rounded-full bg-brand-500 transition-[width] duration-700" :class="football.running ? 'animate-pulse' : ''" :style="{ width: `${pct(leaguesDone, football.total)}%` }" />
      </div>
    </div>
    <details v-if="!football.running && football.errors.length" class="mt-3 text-xs">
      <summary class="cursor-pointer text-warning">{{ football.errors.length }} {{ football.errors.length === 1 ? 'error' : 'errores' }}</summary>
      <ul class="mt-1 space-y-1 text-slate-600"><li v-for="(message, i) in football.errors" :key="i" class="break-words">{{ message }}</li></ul>
    </details>
  </section>
</template>
