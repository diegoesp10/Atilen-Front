<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import JobRunErrors from '@/components/admin/JobRunErrors.vue';
import { runDuration, runStatusLabels, runTone } from '@/components/admin/jobs';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import FitBox from '@/components/ui/FitBox.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { SelectOption } from '@/components/ui/select';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import StatCard from '@/components/ui/StatCard.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useSort } from '@/composables/useSort';
import type { PreviewAccuracyLeagueStatusDto, PreviewAccuracyStatusDto, PreviewTallyDto } from '@/types/api';
import { formatKickoff, type Tone } from '@/utils/format';
import { count, exactRate, hitRate, matchCount, missRate, percent } from '@/utils/previewAccuracy';

/**
 * «Aciertos de la previa» del administrador: lo que tiene guardado el trabajo que los calcula, liga a liga y jornada a
 * jornada de la temporada elegida, qué falta por contar y cuándo cambió cada cosa; y el trabajo, para lanzarlo a mano.
 * Mientras está en marcha se recarga sola.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: []; live: [] }>();

const JOB = 'preview-accuracy';
const RUNNING_EVERY_MS = 4_000;
const IDLE_EVERY_MS = 60_000;

const data = shallowRef<PreviewAccuracyStatusDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const launching = ref(false);
const launched = ref<string | null>(null);
let timer: ReturnType<typeof setTimeout> | null = null;

const job = computed(() => data.value?.job ?? null);
const running = computed(() => job.value?.running ?? false);

async function load(silent = false) {
  if (!silent) loading.value = true;
  try {
    data.value = await adminApi.previewAccuracy(props.token, silent);
    error.value = null;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      stopPolling();
      emit('unauthorized');
      return;
    }
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
    schedule();
  }
}

function schedule() {
  stopPolling();
  if (document.hidden) return;
  timer = setTimeout(() => void load(true), running.value ? RUNNING_EVERY_MS : IDLE_EVERY_MS);
}

function stopPolling() {
  if (timer) clearTimeout(timer);
  timer = null;
}

function onVisibilityChange() {
  if (document.hidden) stopPolling();
  else void load(true);
}

async function launch() {
  launching.value = true;
  launched.value = null;
  try {
    await adminApi.run(props.token, JOB);
    launched.value = 'Recalculando: esta pantalla se pone al día sola en cuanto acabe.';
    // Arranca en segundo plano: un instante después ya figura en marcha.
    stopPolling();
    timer = setTimeout(() => void load(true), 1_000);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) emit('unauthorized');
    else error.value = errorMessage(e);
  } finally {
    launching.value = false;
  }
}

const reload = () => load(true);

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange);
  void load();
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange);
  stopPolling();
});

const state = computed<{ tone: Tone; label: string } | null>(() => {
  const d = data.value;
  if (!d) return null;
  if (!d.job?.enabled) return { tone: 'slate', label: 'Desactivado' };
  if (d.job.running) return { tone: 'blue', label: 'Calculando' };
  if (d.pending > 0) return { tone: 'amber', label: `${count(d.pending)} ${d.pending === 1 ? 'partido' : 'partidos'} por contar` };
  return { tone: 'green', label: 'Al día' };
});

const nextRun = computed(() => {
  const j = job.value;
  if (!j) return '—';
  if (j.running) return 'Ahora';
  if (!j.enabled) return '—';
  return j.nextRunAt ? formatKickoff(j.nextRunAt) : 'Solo a mano';
});

const progressWidth = computed(() => {
  const p = job.value?.progress;
  return p?.total ? `${Math.min(100, (p.done / p.total) * 100)}%` : '0%';
});

const width = (value: number) => `${Math.round(value * 1000) / 10}%`;
const pendingText = (pending: number) => `${count(pending)} por contar`;

// --- Ligas ---
const leagues = computed(() => data.value?.leagues ?? []);
const appOrder = computed(() => new Map(leagues.value.map((l, index) => [l.competitionId, index])));
type SortKey = 'league' | 'matches' | 'hits' | 'exact' | 'matchday' | 'updated' | 'pending';
const { sorted, sortBy, state: sortState, sortKey, sortDesc } = useSort<PreviewAccuracyLeagueStatusDto, SortKey>(
  leagues,
  () => ({
    league: (l) => appOrder.value.get(l.competitionId),
    matches: (l) => l.tally.matches,
    hits: (l) => (l.tally.matches ? hitRate(l.tally) : null),
    exact: (l) => (l.tally.matches ? exactRate(l.tally) : null),
    matchday: (l) => l.lastMatchday,
    updated: (l) => (l.updatedAt ? Date.parse(l.updatedAt) : null),
    pending: (l) => l.pending,
  }),
  'league',
  { desc: false, ascendingFirst: ['league'] },
);
const sortOptions: SelectOption[] = [
  { value: 'league', label: 'Liga' },
  { value: 'matches', label: 'Partidos contados' },
  { value: 'hits', label: 'Acierta' },
  { value: 'exact', label: 'Resultado exacto' },
  { value: 'matchday', label: 'Última jornada' },
  { value: 'updated', label: 'Actualizado' },
  { value: 'pending', label: 'Por contar' },
];

const expanded = ref(new Set<string>());
function toggle(league: PreviewAccuracyLeagueStatusDto) {
  const next = new Set(expanded.value);
  if (!next.delete(league.competitionId)) next.add(league.competitionId);
  expanded.value = next;
}

const tallyLabel = (tally: PreviewTallyDto) => `Acertó ${count(tally.hits)} y falló ${count(tally.misses)} de ${matchCount(tally.matches)}`;

const steps = [[], ['tight'], ['stacked']] as const;
const t = {
  box: 'group/preview overflow-x-hidden data-[stacked]:overflow-x-auto',
  picker: 'hidden border-b border-slate-100 pb-2 group-data-[stacked]/preview:flex',
  table: 'min-w-full text-sm group-data-[stacked]/preview:block group-data-[tight]/preview:text-xs',
  head: 'text-xs text-slate-500 group-data-[stacked]/preview:hidden',
  th: 'px-2 py-2 text-left first:pl-0 last:pr-0 group-data-[tight]/preview:px-1',
  body: 'border-t border-slate-100 group-data-[stacked]/preview:block group-data-[stacked]/preview:first-of-type:border-t-0',
  row: 'align-top group-data-[stacked]/preview:block group-data-[stacked]/preview:pt-3',
  td: 'px-2 py-2 first:pl-0 last:pr-0 group-data-[tight]/preview:px-1 group-data-[stacked]/preview:block group-data-[stacked]/preview:px-0 group-data-[stacked]/preview:py-0.5',
  num: 'text-right tabular-nums group-data-[stacked]/preview:text-left',
  label: 'hidden text-xs text-slate-500 group-data-[stacked]/preview:inline',
  detail: 'group-data-[stacked]/preview:block',
} as const;
</script>

<template>
  <section class="space-y-6">
    <div class="card space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex min-w-0 flex-wrap items-center gap-2">
          <h2 class="font-semibold text-slate-900">Aciertos de la previa</h2>
          <InfoTip label="Cómo se calculan los aciertos de la previa">
            Para cada partido jugado se rehace la previa con lo que se sabía antes de que empezara (la misma de la pantalla del partido) y
            se guarda si acertó el ganador y el resultado exacto. Se pone al día sola en cuanto llegan resultados nuevos o corregidos: la
            jornada de las ligas y el resultado de las actas cerradas. También al arrancar la API, cada 6 horas por si acaso y cuando la
            lanzas aquí. Solo cambia lo que hace falta: los partidos recién jugados y los de después de un resultado corregido.
          </InfoTip>
          <Badge v-if="state" :tone="state.tone">{{ state.label }}</Badge>
        </div>
        <button type="button" class="btn-ghost btn-sm" :disabled="loading" @click="load()"><Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Actualizar</button>
      </div>

      <Alert v-if="error" kind="error">{{ error }}</Alert>
      <Alert v-if="launched && !error" kind="success">{{ launched }}</Alert>
      <LoadingState v-if="loading && !data" label="Cargando los aciertos de la previa" shape="lines" />

      <template v-if="data">
        <div v-if="job?.progress" role="status">
          <div class="mb-1 flex justify-between gap-2 text-xs text-slate-600">
            <span class="min-w-0 break-words">{{ job.progress.current ?? 'Preparando…' }}</span>
            <span v-if="job.progress.total" class="shrink-0 tabular-nums">{{ job.progress.done }}/{{ job.progress.total }}</span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
            <div class="h-full rounded-full bg-brand-500 transition-[width] duration-700" :style="{ width: progressWidth }" />
          </div>
        </div>

        <dl class="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt class="text-slate-500">Temporada</dt>
          <dd class="font-medium text-slate-900">{{ data.seasonLabel ?? '—' }}</dd>
          <dt class="text-slate-500">Último cambio</dt>
          <dd class="font-medium text-slate-900">{{ data.updatedAt ? formatKickoff(data.updatedAt) : 'Aún no hay nada contado' }}</dd>
          <dt class="text-slate-500">Próxima</dt>
          <dd class="font-medium text-slate-900">{{ nextRun }}</dd>
          <template v-if="job?.lastRun">
            <dt class="text-slate-500">Última</dt>
            <dd class="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-900">
              <span class="font-medium">{{ formatKickoff(job.lastRun.startedAt) }} · {{ runDuration(job.lastRun) }}</span>
              <Badge :tone="runTone(job.lastRun)">{{ runStatusLabels[job.lastRun.status] }}</Badge>
              <span class="text-xs text-slate-500">{{ job.lastRun.manual ? 'A mano' : 'Sola' }}</span>
            </dd>
          </template>
        </dl>
        <p v-if="job?.lastRun?.summary" class="break-words text-xs text-slate-600">{{ job.lastRun.summary }}</p>
        <JobRunErrors v-if="job?.lastRun" :run="job.lastRun" :title="job.title" :token="token" :reload="reload" @unauthorized="emit('unauthorized')" />

        <div class="flex flex-wrap gap-2">
          <button v-if="running" type="button" class="btn-primary" @click="emit('live')">
            <Icon icon="eye" class="h-3.5 w-3.5" /> En marcha · verlo en directo
          </button>
          <template v-else>
            <button v-busy="launching" type="button" class="btn-primary" :disabled="!job?.enabled || launching" @click="launch">
              <Icon icon="play" class="h-3.5 w-3.5" /> Recalcular ahora
            </button>
            <button type="button" class="btn-ghost" @click="emit('live')"><Icon icon="eye" class="h-3.5 w-3.5" /> En directo</button>
          </template>
        </div>
      </template>
    </div>

    <template v-if="data">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Acierta" :value="percent(hitRate(data.total))" :hint="`${count(data.total.hits)} de ${matchCount(data.total.matches)}`" accent />
        <StatCard label="Falla" :value="percent(missRate(data.total))" :hint="`${matchCount(data.total.misses)}`" />
        <StatCard label="Resultado exacto" :value="percent(exactRate(data.total))" :hint="matchCount(data.total.exactScores)" />
        <StatCard label="Por contar" :value="count(data.pending)" :hint="data.pending ? 'Se cuentan en la próxima pasada' : 'Todo lo jugado está contado'" />
      </div>

      <section class="card space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="font-semibold text-slate-900">Liga a liga</h2>
          <InfoTip label="Qué enseña cada liga">
            Lo guardado de cada liga en la temporada elegida. «Por contar» son los partidos jugados que aún no están contados o cuyo
            resultado ha cambiado desde que se contaron. Pulsa una liga para verla jornada a jornada.
          </InfoTip>
        </div>

        <p v-if="leagues.length === 0" class="text-sm text-slate-500">Ninguna liga tiene todavía partidos jugados en esta temporada.</p>
        <FitBox v-else :steps="steps" :class="t.box">
          <SortPicker
            :class="t.picker"
            :options="sortOptions"
            :sort-key="sortKey"
            :sort-desc="sortDesc"
            :kinds="{ updated: 'date' }"
            label="Columna por la que se ordenan las ligas"
            @sort="sortBy"
          />
          <table :class="t.table">
            <thead :class="t.head">
              <tr>
                <SortHeader :class="t.th" label="Liga" title="Liga, en el orden de la app" v-bind="sortState('league')" @sort="sortBy('league')" />
                <SortHeader :class="t.th" class="text-right" label="Partidos" title="Partidos contados" v-bind="sortState('matches')" @sort="sortBy('matches')" />
                <SortHeader :class="t.th" label="Acierta" v-bind="sortState('hits')" @sort="sortBy('hits')" />
                <SortHeader :class="t.th" class="text-right" label="Exacto" title="Resultado exacto" v-bind="sortState('exact')" @sort="sortBy('exact')" />
                <SortHeader :class="t.th" class="text-right" label="Jornada" title="Última jornada contada" v-bind="sortState('matchday')" @sort="sortBy('matchday')" />
                <SortHeader :class="t.th" label="Actualizado" title="Último cambio guardado" v-bind="sortState('updated')" @sort="sortBy('updated')" />
                <SortHeader :class="t.th" label="Estado" title="Partidos por contar" v-bind="sortState('pending')" @sort="sortBy('pending')" />
              </tr>
            </thead>
            <tbody v-for="league in sorted" :key="league.competitionId" :class="t.body">
              <tr :class="t.row">
                <td :class="t.td">
                  <button
                    type="button"
                    class="inline-flex min-w-0 items-start gap-1.5 text-left pointer-coarse:min-h-tap hover:text-brand-500"
                    :aria-expanded="expanded.has(league.competitionId)"
                    :aria-controls="`preview-days-${league.competitionId}`"
                    @click="toggle(league)"
                  >
                    <Icon :icon="expanded.has(league.competitionId) ? 'chevron-down' : 'chevron-right'" class="mt-1 h-2.5 w-2.5 shrink-0 text-slate-400" />
                    <span class="min-w-0">
                      <span class="block break-words font-medium text-slate-900">{{ league.name }}</span>
                      <span class="block text-xs text-slate-500">{{ league.territory.name }}</span>
                    </span>
                  </button>
                </td>
                <td :class="[t.td, t.num]"><span :class="t.label">Partidos: </span>{{ count(league.tally.matches) }}</td>
                <td :class="t.td">
                  <span :class="t.label">Acierta: </span>
                  <span v-if="league.tally.matches" class="inline-flex items-center gap-2 whitespace-nowrap">
                    <span class="flex h-1.5 w-16 overflow-hidden rounded-full bg-surface-2" role="img" :aria-label="tallyLabel(league.tally)">
                      <span class="h-full bg-win-solid" :style="{ width: width(hitRate(league.tally)) }" />
                      <span class="h-full bg-loss-solid" :style="{ width: width(missRate(league.tally)) }" />
                    </span>
                    <strong class="font-figures text-slate-900">{{ percent(hitRate(league.tally)) }}</strong>
                  </span>
                  <span v-else class="text-slate-400">—</span>
                </td>
                <td :class="[t.td, t.num]"><span :class="t.label">Exacto: </span>{{ league.tally.matches ? percent(exactRate(league.tally)) : '—' }}</td>
                <td :class="[t.td, t.num]"><span :class="t.label">Última jornada: </span>{{ league.lastMatchday ? `J${league.lastMatchday}` : '—' }}</td>
                <td :class="t.td" class="whitespace-nowrap text-slate-700">
                  <span :class="t.label">Actualizado: </span>{{ league.updatedAt ? formatKickoff(league.updatedAt) : '—' }}
                </td>
                <td :class="t.td">
                  <Badge :tone="league.pending ? 'amber' : 'green'">{{ league.pending ? pendingText(league.pending) : 'Al día' }}</Badge>
                </td>
              </tr>
              <tr v-if="expanded.has(league.competitionId)" :id="`preview-days-${league.competitionId}`" :class="t.detail">
                <td colspan="7" :class="t.detail" class="pb-4 pt-1">
                  <ul class="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2" :aria-label="`${league.name}, jornada a jornada`">
                    <li v-for="day in league.matchdays" :key="day.matchday" class="rounded-lg border border-line bg-surface-2 p-3 text-xs">
                      <div class="flex items-center justify-between gap-2">
                        <strong class="text-sm text-slate-900">J{{ day.matchday }}</strong>
                        <Badge :tone="day.pending ? 'amber' : 'green'">{{ day.pending ? pendingText(day.pending) : 'Al día' }}</Badge>
                      </div>
                      <template v-if="day.tally.matches">
                        <div class="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-3" role="img" :aria-label="tallyLabel(day.tally)">
                          <span class="h-full bg-win-solid" :style="{ width: width(hitRate(day.tally)) }" />
                          <span class="h-full bg-loss-solid" :style="{ width: width(missRate(day.tally)) }" />
                        </div>
                        <p class="mt-1.5 text-slate-700">
                          <strong class="font-figures text-slate-900">{{ count(day.tally.hits) }}/{{ count(day.tally.matches) }}</strong> aciertos ·
                          {{ count(day.tally.exactScores) }} {{ day.tally.exactScores === 1 ? 'exacto' : 'exactos' }}
                        </p>
                      </template>
                      <p v-else class="mt-2 text-slate-500">Sin contar todavía</p>
                      <p v-if="day.updatedAt" class="mt-0.5 text-slate-500">{{ formatKickoff(day.updatedAt) }}</p>
                    </li>
                  </ul>
                </td>
              </tr>
            </tbody>
          </table>
        </FitBox>
      </section>
    </template>
  </section>
</template>
