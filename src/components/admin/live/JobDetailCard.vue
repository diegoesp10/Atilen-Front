<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import type { JobLiveDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { jobIcons, jobState, runDuration, runStatusLabels, runTone, scheduleText } from '@/components/admin/jobs';
import JobRunErrors from '@/components/admin/JobRunErrors.vue';
import JobEventRow from './JobEventRow.vue';
import { elapsed, pct, ringClass, toneText } from './liveDownloads';

/** El apartado de uno de los demás trabajos (árbitros, plazas, actas de la semana, avisos…): su avance y lo último que ha tocado. */
defineProps<{ live: JobLiveDto; token: string; now: number; highlighted: boolean; reload: () => Promise<void> }>();
const emit = defineEmits<{ unauthorized: [] }>();
</script>

<template>
  <section :id="`live-${live.job.name}`" class="card scroll-mt-24 transition" :class="ringClass(highlighted)">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="eyebrow">{{ live.job.enabled ? scheduleText(live.job) : 'Desactivado' }}</p>
        <h2 class="mt-1 flex items-center gap-2 text-lg font-bold text-slate-900">
          <span v-if="live.job.running" class="busy-spinner h-4 w-4 text-brand-500" aria-hidden="true" />
          <Icon v-else :icon="jobIcons[live.job.name] ?? 'clock'" class="h-4 w-4 text-slate-400" />
          {{ live.job.title }}
        </h2>
        <p class="text-sm" :class="toneText[jobState(live.job).tone]">
          {{ live.job.running ? (live.startedAt ? `En marcha desde hace ${elapsed(live.startedAt, now)}` : 'En marcha') : jobState(live.job).label }}
        </p>
      </div>
      <div v-if="live.job.running && live.job.progress?.total" class="shrink-0 sm:text-right">
        <p class="font-figures text-2xl font-extrabold tabular-nums text-slate-900">{{ live.job.progress.done }}<span class="text-sm font-medium text-slate-500">/{{ live.job.progress.total }}</span></p>
      </div>
    </div>
    <p class="mt-2 break-words text-xs text-slate-500">{{ live.job.description }}</p>

    <div v-if="live.job.running" class="mt-3">
      <p class="mb-1 break-words text-xs text-slate-600">{{ live.job.progress?.current ?? 'Preparando…' }}</p>
      <div class="h-2 overflow-hidden rounded-full bg-surface-3">
        <div
          class="h-full rounded-full bg-brand-500 transition-[width] duration-700"
          :class="live.job.progress?.total ? '' : 'w-1/3 animate-pulse'"
          :style="live.job.progress?.total ? { width: `${pct(live.job.progress.done, live.job.progress.total)}%` } : undefined"
        />
      </div>
    </div>
    <div v-else-if="live.job.lastRun" class="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-xs">
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
        <Badge :tone="runTone(live.job.lastRun)">{{ runStatusLabels[live.job.lastRun.status] }}</Badge>
        <span>Última: {{ formatKickoff(live.job.lastRun.startedAt) }} · {{ runDuration(live.job.lastRun) }} · {{ live.job.lastRun.requests }} llamadas{{ live.job.lastRun.manual ? ' · a mano' : '' }}</span>
      </p>
      <p v-if="live.job.lastRun.summary" class="mt-1 text-slate-700">{{ live.job.lastRun.summary }}</p>
      <JobRunErrors
        :run="live.job.lastRun"
        :title="live.job.title"
        :token="token"
        :reload="reload"
        class="mt-1"
        @unauthorized="emit('unauthorized')"
      />
    </div>

    <TransitionGroup v-if="live.feed.length" tag="ul" name="feed" class="mt-3 max-h-[24rem] divide-y divide-line overflow-y-auto pr-1">
      <JobEventRow v-for="event in live.feed" :key="event.id" :event="event" />
    </TransitionGroup>
    <p v-else-if="!live.job.running" class="mt-3 text-xs text-slate-500">
      Sin detalle desde que arrancó la API: al lanzarlo verás aquí, según avanza, cada cosa que toca.
    </p>
  </section>
</template>

<style scoped>
/* Las filas son de JobEventRow: su raíz lleva también el atributo de este componente, así que esto les llega. */
.feed-enter-active {
  transition: all 0.45s ease;
}
.feed-enter-from {
  opacity: 0;
  transform: translateY(-8px);
  background-color: rgb(59 130 246 / 0.15);
}
</style>
