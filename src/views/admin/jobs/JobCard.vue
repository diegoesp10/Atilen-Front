<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import FootballSyncPanel from '@/components/admin/FootballSyncPanel.vue';
import JobRunErrors from '@/components/admin/JobRunErrors.vue';
import { pauseText, runDuration as duration, runStatusLabels as statusLabels, runTone, scheduleText as interval, until } from '@/components/admin/jobs';
import type { JobDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { usage } from './jobsView';

/**
 * La tarjeta de un trabajo en segundo plano: su estado, la pausa de la federación si la hay, su avance, la próxima y la
 * última ejecución con sus errores, y lanzarlo a mano o verlo en directo (los datos de las ligas, con su propio panel).
 */
defineProps<{ job: JobDto; token: string; launching: string | null; reload: () => Promise<void> }>();
const emit = defineEmits<{ launch: [job: JobDto]; watchLive: [job: string]; syncLaunched: [message: string]; unauthorized: [] }>();
</script>

<template>
  <article class="card" :class="job.name === 'football-data' ? 'lg:col-span-2' : ''">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-semibold text-slate-900">{{ job.title }}</h2>
        <p class="mt-0.5 text-xs text-slate-500">{{ job.description }}</p>
      </div>
      <Badge v-if="!job.enabled" tone="slate">Desactivado</Badge>
      <Badge v-else-if="job.running" tone="blue">En marcha</Badge>
      <Badge v-else-if="job.pause" tone="amber">En pausa</Badge>
      <Badge v-else tone="green">{{ interval(job) }}</Badge>
    </div>

    <p v-if="job.pause" class="mt-3 flex items-start gap-2 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-xs text-slate-700">
      <Icon :icon="job.pause.kind === 'rest' ? 'mug-hot' : 'pause'" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
      <span>
        <strong class="text-slate-900">{{ pauseText(job) }}.</strong>
        {{ job.pause.reason ?? 'La federación limita las peticiones.' }} Sigue sola a esa hora; si lo lanzas antes, queda pedido para entonces.
      </span>
    </p>

    <div v-if="job.progress" class="mt-3">
      <div class="mb-1 flex justify-between gap-2 text-xs text-slate-600">
        <span class="min-w-0 break-words">{{ job.progress.current ?? 'Preparando…' }}</span>
        <span v-if="job.progress.total" class="shrink-0 tabular-nums">{{ job.progress.done }}/{{ job.progress.total }}</span>
      </div>
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
        <div class="h-full rounded-full bg-brand-500 transition-[width] duration-700" :style="{ width: `${usage(job.progress.done, job.progress.total)}%` }" />
      </div>
    </div>

    <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
      <dt class="text-slate-500">Próxima</dt>
      <dd class="text-right text-slate-800">{{ job.running ? 'Ahora' : job.external ? 'Al subir un vídeo' : job.pause ? `Al acabar la pausa (${until(job.pause.until)})` : job.nextRunAt ? formatKickoff(job.nextRunAt) : job.enabled ? 'Solo a mano' : '—' }}</dd>
      <template v-if="job.lastRun">
        <dt class="text-slate-500">Última</dt>
        <dd class="text-right text-slate-800">{{ formatKickoff(job.lastRun.startedAt) }} · {{ duration(job.lastRun) }}</dd>
        <template v-if="job.lastRun.scope">
          <dt class="text-slate-500">Alcance</dt>
          <dd class="text-right text-slate-800">{{ job.lastRun.scope }}</dd>
        </template>
        <dt class="text-slate-500">Resultado</dt>
        <dd class="text-right"><Badge :tone="runTone(job.lastRun)">{{ statusLabels[job.lastRun.status] }}</Badge> <span class="text-xs text-slate-500">{{ job.lastRun.requests }} llamadas{{ job.lastRun.manual ? ' · a mano' : '' }}{{ job.realData && job.lastRun.environment ? ` · ${job.lastRun.environment}` : '' }}</span></dd>
      </template>
    </dl>
    <p v-if="job.lastRun?.summary" class="mt-2 text-xs text-slate-600">{{ job.lastRun.summary }}</p>
    <JobRunErrors
      v-if="job.lastRun"
      :run="job.lastRun"
      :title="job.title"
      :token="token"
      :reload="reload"
      class="mt-2"
      @unauthorized="emit('unauthorized')"
    />

    <FootballSyncPanel
      v-if="job.name === 'football-data'"
      :token="token"
      :running="job.running"
      :enabled="job.enabled"
      @launched="emit('syncLaunched', $event)"
      @unauthorized="emit('unauthorized')"
    />
    <p v-else-if="job.external" class="mt-4 text-xs text-slate-500">
      Lo hace el servicio de vídeo, en su propio proceso, cada vez que se sube un vídeo: aquí solo se ve su historial.
    </p>
    <div v-else class="mt-4 flex flex-wrap gap-2">
      <button v-if="job.running" type="button" class="btn-primary" @click="emit('watchLive', job.name)">
        <Icon icon="eye" class="h-3.5 w-3.5" /> En marcha · verlo en directo
      </button>
      <button
        v-else
        v-busy="launching === job.name"
        type="button"
        class="btn-primary"
        :disabled="!job.enabled || launching !== null"
        @click="emit('launch', job)"
      >
        <Icon icon="play" class="h-3.5 w-3.5" /> {{ job.pause ? `Lanzar (empieza a ${until(job.pause.until)})` : 'Lanzar ahora' }}
      </button>
      <button v-if="!job.running" type="button" class="btn-ghost" @click="emit('watchLive', job.name)">
        <Icon icon="eye" class="h-3.5 w-3.5" /> En directo
      </button>
    </div>
  </article>
</template>
