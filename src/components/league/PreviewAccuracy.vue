<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import AppChart from '@/components/charts/AppChart.vue';
import TeamPreviewAccuracy from '@/components/league/TeamPreviewAccuracy.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { accuracyByConfidenceOption, accuracyByLeagueHeight, accuracyByLeagueOption, accuracyByMatchdayOption } from '@/charts/previewAccuracy';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';
import type { PreviewAccuracyDto, PreviewCheckDto, PreviewTallyDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { RANDOM_RATE, count, exactRate, hitRate, homeRate, missRate, percent, pickLabels } from '@/utils/previewAccuracy';

/**
 * Aciertos de la previa (pestaña de la liga, pública): de los partidos ya jugados de la temporada, cuántos acabaron como la
 * previa daba por más probable. Como en el previsor, primero tu club o tu equipo si juega en la liga elegida (su cuenta y
 * sus partidos jornada a jornada); luego todas las ligas y la elegida, cada liga, jornada a jornada, según lo clara que
 * veía la previa su resultado, y los partidos de una jornada de la liga elegida con lo que daba la previa.
 */
const props = defineProps<{ competitionId: string; highlightTeamIds?: string[] }>();
const settings = useSettingsStore();
const auth = useAuthStore();
const wide = useMediaQuery('(min-width: 768px)');

const highlighted = computed(() => props.highlightTeamIds ?? []);
const matchday = ref<number | null>(null);
const data = shallowRef<PreviewAccuracyDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
let latest = 0;

async function load() {
  const call = ++latest;
  loading.value = true;
  error.value = null;
  try {
    const result = await api.stats.previewAccuracy(props.competitionId, matchday.value, highlighted.value);
    if (call !== latest) return;
    data.value = result;
    if (matchday.value === null && result.competition?.matchday) matchday.value = result.competition.matchday;
  } catch (e) {
    if (call === latest) error.value = errorMessage(e);
  } finally {
    if (call === latest) loading.value = false;
  }
}

watch(() => props.competitionId, () => {
  matchday.value = null;
  void load();
}, { immediate: true });
watch(matchday, (value, old) => {
  if (old !== null && value !== null && value !== data.value?.competition?.matchday) void load();
});
// Tus equipos llegan con la sesión: si cambian, se vuelve a pedir con ellos.
watch(() => highlighted.value.join(), (value, old) => {
  if (value !== old) void load();
});

const total = computed(() => data.value?.total ?? null);
const league = computed(() => data.value?.competition ?? null);
// Los tuyos que juegan en la liga elegida, como en el previsor.
const myTeams = computed(() => (data.value?.teams ?? []).filter((t) => t.competitionId === props.competitionId));
const myTitle = computed(() => (auth.isClub ? 'Tu club' : 'Tu equipo'));
const isMine = (match: PreviewCheckDto) => highlighted.value.includes(match.homeTeam.id) || highlighted.value.includes(match.awayTeam.id);

const matchdayOptions = computed(() => {
  const days = league.value?.playedMatchdays ?? [];
  return days.map((day, i) => ({ value: day, label: `Jornada ${day}${i === 0 ? ' (la última)' : ''}` }));
});

const figures = (tally: PreviewTallyDto) => [
  { key: 'hit', label: 'Acertó', value: percent(hitRate(tally)), hint: `${count(tally.hits)} de ${count(tally.matches)} partidos`, tone: 'text-win', icon: 'circle-check' },
  { key: 'miss', label: 'Falló', value: percent(missRate(tally)), hint: `${count(tally.misses)} partidos`, tone: 'text-loss', icon: 'circle-xmark' },
  { key: 'exact', label: 'Resultado exacto', value: percent(exactRate(tally)), hint: `${count(tally.exactScores)} partidos`, tone: 'text-slate-500', icon: 'crosshairs' },
  { key: 'home', label: 'Siempre el local', value: percent(homeRate(tally)), hint: `al azar, ${percent(RANDOM_RATE)}`, tone: 'text-slate-500', icon: 'house' },
];

// Arriba, dos bloques iguales: todas las ligas y la elegida.
const blocks = computed(() => {
  const d = data.value;
  if (!d) return [];
  const leagues = `${d.leagues.length} ${d.leagues.length === 1 ? 'liga' : 'ligas'}${d.seasonLabel ? ` · temporada ${d.seasonLabel}` : ''}`;
  return [
    { key: 'all', title: 'Todas las ligas', sub: leagues, tally: d.total },
    ...(d.competition ? [{ key: 'league', title: d.competition.name, sub: 'La liga elegida', tally: d.competition.tally }] : []),
  ];
});

const leagueOption = computed(() =>
  data.value && total.value && data.value.leagues.length
    ? accuracyByLeagueOption(data.value.leagues, total.value, props.competitionId, settings.resolvedTheme, !wide.value)
    : null);
const matchdayOption = computed(() =>
  data.value && data.value.matchdays.length
    ? accuracyByMatchdayOption(data.value.matchdays, league.value ? { name: league.value.name, matchdays: league.value.matchdays } : null, settings.resolvedTheme, !wide.value)
    : null);
const confidenceOption = computed(() =>
  data.value && data.value.confidence.some((b) => b.tally.matches > 0) ? accuracyByConfidenceOption(data.value.confidence, settings.resolvedTheme, !wide.value) : null);

const score = (m: PreviewCheckDto) => `${m.homeGoals}–${m.awayGoals}`;
const sides = (m: PreviewCheckDto) => [{ team: m.homeTeam, goals: m.homeGoals }, { team: m.awayTeam, goals: m.awayGoals }];
</script>

<template>
  <div class="space-y-6">
    <LoadingState v-if="loading && !data" label="Contando los aciertos de la previa" shape="cards" :count="3" />
    <Alert v-else-if="error" kind="error">{{ error }}</Alert>
    <Alert v-else-if="total && total.matches === 0" kind="info">
      Todavía no hay partidos jugados {{ data?.seasonLabel ? `en la temporada ${data.seasonLabel}` : 'esta temporada' }}: los aciertos de la previa se cuentan desde la primera jornada.
    </Alert>

    <template v-else-if="data && total">
      <!-- Tu club o tu equipo, primero -->
      <section v-for="entry in myTeams" :key="entry.team.id" class="card border-brand-500/50" :class="{ 'is-refreshing': loading }">
        <TeamPreviewAccuracy :entry="entry" :title="myTitle" :season-label="data.seasonLabel" />
      </section>
      <p v-if="myTeams.length" class="eyebrow -mb-3 pt-2">Todos los partidos</p>

      <!-- Todas las ligas y la elegida -->
      <div class="grid grid-cols-1 gap-6" :class="{ 'lg:grid-cols-2': league, 'is-refreshing': loading }">
        <section v-for="block in blocks" :key="block.key" class="card @container">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="eyebrow flex items-center gap-1.5"><Icon icon="crosshairs" class="h-3 w-3" />{{ block.sub }}</p>
              <h2 class="mt-1 break-words text-xl font-bold text-slate-900">{{ block.title }}</h2>
            </div>
            <InfoTip v-if="block.key === 'all'" label="Cómo se cuentan los aciertos de la previa">
              Antes de cada partido, la previa calcula la probabilidad de victoria local, empate y victoria visitante solo con lo
              jugado hasta entonces (goles a favor y en contra de cada equipo, la media de la liga y la ventaja de jugar en casa).
              Acierta si el partido acaba como daba por más probable y falla si no. Es la misma previa que ve el cuerpo técnico en
              cada partido. «Resultado exacto» es el marcador más probable y se cuenta aparte: puede ser un empate aunque la previa
              diera ganador. «Siempre el local» es lo que acertaría quien diera siempre por ganador al equipo de casa; al azar se
              acertaría uno de cada tres. Es una estimación matemática, solo informativa.
            </InfoTip>
          </div>
          <dl class="mt-4 grid grid-cols-2 gap-3 @lg:grid-cols-4">
            <div v-for="figure in figures(block.tally)" :key="figure.key" class="@container rounded-lg border border-line bg-surface-2 px-3 py-2">
              <dt class="text-xs font-semibold uppercase tracking-wide" :class="figure.tone"><Icon :icon="figure.icon" class="mr-1 h-3 w-3" />{{ figure.label }}</dt>
              <dd class="font-figures text-2xl font-extrabold text-slate-900 @[9rem]:text-3xl">{{ figure.value }}</dd>
              <dd class="text-xs text-slate-500">{{ figure.hint }}</dd>
            </div>
          </dl>
          <div class="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" :aria-label="`Acertó ${count(block.tally.hits)} y falló ${count(block.tally.misses)} de ${count(block.tally.matches)} partidos`">
            <div class="h-full bg-win-solid" :style="{ width: `${hitRate(block.tally) * 100}%` }" />
            <div class="h-full bg-loss-solid" :style="{ width: `${missRate(block.tally) * 100}%` }" />
          </div>
        </section>
      </div>
      <Alert v-if="!league" kind="info">Esta liga no tiene partidos jugados en la temporada elegida.</Alert>

      <section class="card" :class="{ 'is-refreshing': loading }">
        <div class="flex items-start justify-between gap-2">
          <h3 class="font-semibold text-slate-900">Liga a liga</h3>
          <InfoTip label="Qué enseña el gráfico de cada liga">
            Lo que acertó la previa en cada liga; la línea discontinua es lo de todas juntas y la liga elegida va resaltada. Pasa
            por encima de una liga (o tócala) para ver sus partidos, los resultados exactos y lo que acertaría quien diera siempre
            por ganador al local.
          </InfoTip>
        </div>
        <AppChart v-if="leagueOption" class="mt-3" :option="leagueOption" :height="accuracyByLeagueHeight(data.leagues.length, !wide)" label="Porcentaje de aciertos de la previa en cada liga" />
      </section>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2" :class="{ 'is-refreshing': loading }">
        <section class="card">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-slate-900">Jornada a jornada</h3>
            <InfoTip label="Qué enseña el gráfico por jornada">
              Las barras son lo que acertó la previa en cada jornada, con todas las ligas juntas; las líneas, lo acumulado hasta esa
              jornada (de todas y de la liga elegida). En la primera jornada la previa casi no sabe nada de los equipos: con cada
              jornada jugada tiene más datos.
            </InfoTip>
          </div>
          <AppChart v-if="matchdayOption" class="mt-3" :option="matchdayOption" :height="320" label="Aciertos de la previa por jornada y acumulados" />
        </section>
        <section class="card">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-slate-900">Cuanto más clara la ve, más acierta</h3>
            <InfoTip label="Qué enseña el gráfico de confianza">
              Los partidos se agrupan por la probabilidad que la previa daba a su resultado. En cada grupo, la barra gris es lo que
              daba de media y la verde, lo que acertó de verdad: si se parecen, la previa está bien medida (cuando dice un 55 %,
              acierta más o menos la mitad y algo más).
            </InfoTip>
          </div>
          <AppChart v-if="confidenceOption" class="mt-3" :option="confidenceOption" :height="320" label="Probabilidad que daba la previa frente a lo que acertó" />
        </section>
      </div>

      <!-- Partido a partido, una jornada de la liga elegida -->
      <section v-if="league && league.matchday" class="card" :class="{ 'is-refreshing': loading }">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-1">
            <h3 class="font-semibold text-slate-900">Partido a partido · {{ league.name }}</h3>
            <InfoTip label="Qué sale en cada partido">
              Para cada partido jugado de la jornada, lo que daba la previa antes de empezar (y con qué probabilidad), cómo acabó y
              si acertó. «Exacto» marca los partidos que acabaron con el marcador más probable de la previa.
            </InfoTip>
          </div>
          <SearchSelect
            class="w-full sm:w-52"
            size="sm"
            :model-value="matchday ?? league.matchday"
            :options="matchdayOptions"
            aria-label="Jornada de la lista de partidos"
            @update:model-value="matchday = ($event as number | null)"
          />
        </div>
        <ul class="mt-3 divide-y divide-line">
          <li v-for="m in league.matches" :key="m.matchId" class="@container py-2.5" :class="{ 'my-club-row -mx-2 rounded-lg px-2': isMine(m) }">
            <div class="flex flex-col gap-2 @xl:flex-row @xl:items-center @xl:gap-4">
              <!-- En estrecho, cada equipo en su línea con sus goles; con sitio, local – marcador – visitante -->
              <RouterLink :to="{ name: 'match', params: { matchId: m.matchId } }" class="flex min-w-0 flex-col gap-1.5 hover:text-accent-400 @md:hidden">
                <span v-for="side in sides(m)" :key="side.team.id" class="flex min-w-0 items-center gap-2">
                  <TeamCrest :src="side.team.crestUrl" :name="side.team.name" :short-name="side.team.shortName" size="xs" />
                  <span class="min-w-0 flex-1 break-words text-sm font-medium leading-snug text-slate-900">{{ side.team.name }}</span>
                  <span class="w-6 shrink-0 text-right font-figures text-base font-bold text-slate-900">{{ side.goals }}</span>
                </span>
              </RouterLink>
              <RouterLink :to="{ name: 'match', params: { matchId: m.matchId } }" class="hidden min-w-0 flex-1 items-center gap-3 hover:text-accent-400 @md:flex">
                <span class="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
                  <span class="min-w-0 break-words text-sm font-medium leading-snug text-slate-900">{{ m.homeTeam.name }}</span>
                  <TeamCrest :src="m.homeTeam.crestUrl" :name="m.homeTeam.name" :short-name="m.homeTeam.shortName" size="xs" />
                </span>
                <span class="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 font-figures text-base font-bold text-slate-900 ring-1 ring-line">{{ score(m) }}</span>
                <span class="flex min-w-0 flex-1 items-center gap-2">
                  <TeamCrest :src="m.awayTeam.crestUrl" :name="m.awayTeam.name" :short-name="m.awayTeam.shortName" size="xs" />
                  <span class="min-w-0 break-words text-sm font-medium leading-snug text-slate-900">{{ m.awayTeam.name }}</span>
                </span>
              </RouterLink>
              <div class="flex flex-wrap items-center gap-2 text-xs @xl:w-80 @xl:shrink-0 @xl:justify-end">
                <span class="text-slate-500" :title="formatKickoff(m.kickoffAt)">La previa: <strong class="text-slate-800">{{ pickLabels[m.pick] }}</strong> ({{ percent(m.pickProbability) }})</span>
                <Badge v-if="m.exactScore" tone="blue">Exacto {{ m.mostLikelyScore }}</Badge>
                <Badge :tone="m.hit ? 'green' : 'red'"><Icon :icon="m.hit ? 'check' : 'xmark'" class="mr-1 h-2.5 w-2.5" />{{ m.hit ? 'Acertó' : 'Falló' }}</Badge>
              </div>
            </div>
          </li>
        </ul>
        <p class="mt-2 text-xs text-slate-500">
          Jornada {{ league.matchday }}: {{ league.matches.filter((m) => m.hit).length }} de {{ league.matches.length }} acertados.
        </p>
      </section>
    </template>
  </div>
</template>
