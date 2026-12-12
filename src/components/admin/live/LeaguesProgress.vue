<script setup lang="ts">
import type { SyncLeagueDto } from '@/types/api';
import { stages, stageState } from './liveDownloads';

/** Cada liga de la descarga con su fase (calendario, equipos, partidos, clasificación, plantillas) y sus cifras. */
defineProps<{ leagues: SyncLeagueDto[] }>();
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Ligas</h2>
    <p class="mb-4 text-xs text-slate-500">Cada liga pasa por calendario, equipos, partidos, clasificación y, si se piden, plantillas.</p>
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="league in leagues"
        :key="league.name"
        class="rounded-xl border p-3 transition"
        :class="league.status === 'running' ? 'border-brand-400 bg-brand-500/10 shadow-card' : league.status === 'failed' ? 'border-danger-line' : 'border-line bg-surface-2'"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="min-w-0 break-words font-semibold text-slate-900">{{ league.name }}</p>
          <span v-if="league.status === 'running'" class="busy-spinner h-3.5 w-3.5 shrink-0 text-brand-500" aria-hidden="true" />
          <Icon v-else-if="league.status === 'done'" icon="circle-check" class="h-3.5 w-3.5 shrink-0 text-success" />
          <Icon v-else-if="league.status === 'failed'" icon="circle-xmark" class="h-3.5 w-3.5 shrink-0 text-danger" />
          <Icon v-else icon="clock" class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </div>
        <ol class="mt-2 flex gap-1" aria-label="Fases">
          <li
            v-for="stage in stages"
            :key="stage"
            class="h-1.5 flex-1 rounded-full"
            :class="{ 'bg-success': stageState(league, stage) === 'done', 'animate-pulse bg-brand-500': stageState(league, stage) === 'current', 'bg-surface-3': stageState(league, stage) === 'idle' }"
            :title="stage"
          />
        </ol>
        <p class="mt-1 text-2xs text-slate-500">
          <template v-if="league.status === 'running'">{{ league.stage }}</template>
          <template v-else-if="league.status === 'failed'">{{ league.error ?? 'Falló' }}</template>
          <template v-else-if="league.status === 'pending'">En espera</template>
          <template v-else>Terminada</template>
        </p>
        <dl class="mt-2 grid grid-cols-[repeat(auto-fit,minmax(4.25rem,1fr))] gap-1 text-center">
          <div><dt class="text-2xs uppercase tracking-wide text-slate-500">Equipos</dt><dd class="font-figures font-bold tabular-nums text-slate-900">{{ league.teams }}</dd></div>
          <div><dt class="text-2xs uppercase tracking-wide text-slate-500">Partidos</dt><dd class="font-figures font-bold tabular-nums text-slate-900">{{ league.matches }}</dd></div>
          <div><dt class="text-2xs uppercase tracking-wide text-slate-500">Jugados</dt><dd class="font-figures font-bold tabular-nums text-slate-900">{{ league.played }}</dd></div>
          <div><dt class="text-2xs uppercase tracking-wide text-slate-500">Fichas</dt><dd class="font-figures font-bold tabular-nums text-slate-900">{{ league.roster }}</dd></div>
        </dl>
      </article>
    </div>
  </section>
</template>
