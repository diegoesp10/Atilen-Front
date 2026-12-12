<script setup lang="ts">
import type { JobLiveDto, SheetQueueDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { jobIcons, jobState, runStatusLabels } from '@/components/admin/jobs';
import IconTag from '@/components/ui/IconTag.vue';
import { pct, tileText, toneText } from './liveDownloads';

/** Todos los trabajos en segundo plano de un vistazo, en una franja de tarjetas; cada una lleva a su apartado. */
defineProps<{ jobs: JobLiveDto[]; sheets: SheetQueueDto | null; now: number }>();
const emit = defineEmits<{ reveal: [job: string] }>();
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 class="font-semibold text-slate-900">Trabajos en segundo plano</h2>
      <p class="text-xs text-slate-500">Pulsa uno para ir a su detalle. Se actualiza solo.</p>
    </div>
    <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <button
        v-for="live in jobs"
        :key="live.job.name"
        type="button"
        class="flex min-w-0 items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition hover:border-brand-400/60"
        :class="live.job.running ? 'border-brand-400 bg-surface-2' : 'border-line bg-surface-2'"
        @click="emit('reveal', live.job.name)"
      >
        <IconTag v-if="live.job.running" tone="blue" size="sm" class="mt-0.5"><span class="busy-spinner h-3.5 w-3.5" aria-hidden="true" /></IconTag>
        <IconTag v-else-if="live.job.pause" :icon="live.job.pause.kind === 'rest' ? 'mug-hot' : 'pause'" tone="amber" size="sm" class="mt-0.5" />
        <IconTag v-else :icon="jobIcons[live.job.name] ?? 'clock'" tone="plain" size="sm" class="mt-0.5" />
        <span class="min-w-0 flex-1">
          <span class="block break-words text-sm font-semibold text-slate-900">{{ live.job.title }}</span>
          <span class="block break-words text-xs" :class="toneText[jobState(live.job).tone]">{{ tileText(live, sheets, now) }}</span>
          <span v-if="live.job.running && live.job.progress?.total" class="mt-1.5 block h-1 overflow-hidden rounded-full bg-surface-3">
            <span class="block h-full bg-brand-500 transition-[width] duration-700" :style="{ width: `${pct(live.job.progress.done, live.job.progress.total)}%` }" />
          </span>
          <span v-else-if="live.job.lastRun" class="mt-0.5 block break-words text-2xs text-slate-500">
            Última: {{ formatKickoff(live.job.lastRun.startedAt) }} · {{ runStatusLabels[live.job.lastRun.status] }}
          </span>
        </span>
      </button>
    </div>
  </section>
</template>
