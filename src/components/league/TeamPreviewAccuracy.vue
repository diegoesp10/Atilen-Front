<script setup lang="ts">
import { computed, ref } from 'vue';
import { resultStyle } from '@/components/matches/matchResult';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import type { PreviewCheckDto, PreviewTeamAccuracyDto } from '@/types/api';
import { formatKickoff, outcomeLabels } from '@/utils/format';
import { count, exactRate, hitRate, matchCount, missRate, percent, teamPick, teamResult } from '@/utils/previewAccuracy';

/**
 * Aciertos de la previa de tu equipo en una liga: su cuenta en la temporada elegida, una casilla por jornada (acertó o
 * falló) y sus partidos de la última a la primera, con lo que daba la previa visto por tu equipo (tu victoria, el empate o
 * tu derrota) y cómo acabó. Solo el contenido: lo envuelve quien lo enseña (la pestaña de la liga o la tarjeta de los
 * paneles).
 */
const props = withDefaults(
  defineProps<{
    entry: PreviewTeamAccuracyDto;
    /** «Tu club» o «Tu equipo». */
    title: string;
    seasonLabel?: string | null;
    /** Partidos que se ven sin desplegar la lista, los últimos. */
    limit?: number;
    /** Si el título ya está fuera (la tarjeta de los paneles): sin el escudo grande ni el nombre. */
    compact?: boolean;
  }>(),
  { seasonLabel: null, limit: 5, compact: false },
);

const showAll = ref(false);
const teamId = computed(() => props.entry.team.id);
const tally = computed(() => props.entry.tally);
const latestFirst = computed(() => [...props.entry.matches].reverse());
const shown = computed(() => (showAll.value ? latestFirst.value : latestFirst.value.slice(0, props.limit)));

const figures = computed(() => [
  { key: 'hit', label: 'Acertó', value: percent(hitRate(tally.value)), hint: `${count(tally.value.hits)} de ${matchCount(tally.value.matches)}`, tone: 'text-win', icon: 'circle-check' },
  { key: 'miss', label: 'Falló', value: percent(missRate(tally.value)), hint: `${matchCount(tally.value.misses)}`, tone: 'text-loss', icon: 'circle-xmark' },
  { key: 'exact', label: 'Resultado exacto', value: percent(exactRate(tally.value)), hint: matchCount(tally.value.exactScores), tone: 'text-slate-500', icon: 'crosshairs' },
]);

const isHome = (m: PreviewCheckDto) => m.homeTeam.id === teamId.value;
const rival = (m: PreviewCheckDto) => (isHome(m) ? m.awayTeam : m.homeTeam);
const score = (m: PreviewCheckDto) => `${m.homeGoals}-${m.awayGoals}`;
const pickText = (m: PreviewCheckDto) => resultStyle[teamPick(m, teamId.value)].label;

/** «J5 · vs Real Oviedo B, en casa · Victoria 2-1 · la previa daba Victoria (55 %) · acertó». */
const summary = (m: PreviewCheckDto) =>
  [
    `J${m.matchday}`,
    `vs ${rival(m).name}, ${isHome(m) ? 'en casa' : 'fuera'}`,
    `${resultStyle[teamResult(m, teamId.value)].label} ${score(m)}`,
    `la previa daba ${pickText(m)} (${percent(m.pickProbability)})`,
    m.hit ? 'acertó' : 'falló',
  ].join(' · ');
</script>

<template>
  <div class="@container" :aria-label="`${title}: aciertos de la previa de ${entry.team.name}`">
    <div v-if="!compact" class="flex items-center gap-3">
      <TeamCrest :src="entry.team.crestUrl" :name="entry.team.name" :short-name="entry.team.shortName" size="lg" />
      <div class="min-w-0 flex-1">
        <p class="eyebrow flex items-center gap-1.5"><Icon icon="crosshairs" class="h-3 w-3" />{{ title }} · aciertos de la previa</p>
        <h3 class="min-w-0 break-words text-lg font-bold text-slate-900">{{ entry.team.name }}</h3>
        <p class="text-xs text-slate-500">
          {{ entry.competitionName }} · {{ count(tally.matches) }} {{ tally.matches === 1 ? 'partido jugado' : 'partidos jugados' }}<template v-if="seasonLabel"> · temporada {{ seasonLabel }}</template>
        </p>
      </div>
    </div>
    <p v-else class="text-xs text-slate-500">
      {{ entry.competitionName }} · {{ count(tally.matches) }} {{ tally.matches === 1 ? 'partido jugado' : 'partidos jugados' }}<template v-if="seasonLabel"> · temporada {{ seasonLabel }}</template>
    </p>

    <dl class="mt-4 grid grid-cols-1 gap-3 @sm:grid-cols-3">
      <div v-for="figure in figures" :key="figure.key" class="@container rounded-lg border border-line bg-surface-2 px-3 py-2">
        <dt class="text-xs font-semibold uppercase tracking-wide" :class="figure.tone"><Icon :icon="figure.icon" class="mr-1 h-3 w-3" />{{ figure.label }}</dt>
        <dd class="font-figures text-2xl font-extrabold text-slate-900 @[9rem]:text-3xl">{{ figure.value }}</dd>
        <dd class="text-xs text-slate-500">{{ figure.hint }}</dd>
      </div>
    </dl>
    <div class="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" :aria-label="`Acertó ${count(tally.hits)} y falló ${count(tally.misses)} de ${matchCount(tally.matches)}`">
      <div class="h-full bg-win-solid" :style="{ width: `${hitRate(tally) * 100}%` }" />
      <div class="h-full bg-loss-solid" :style="{ width: `${missRate(tally) * 100}%` }" />
    </div>

    <!-- Una casilla por jornada, de la primera a la última: se ve de un vistazo cuándo acertó -->
    <p class="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">Jornada a jornada</p>
    <ol class="mt-2 flex flex-wrap gap-1" aria-label="Jornada a jornada: si la previa acertó">
      <li v-for="m in entry.matches" :key="m.matchId">
        <RouterLink
          :to="{ name: 'match', params: { matchId: m.matchId } }"
          class="flex h-9 w-10 flex-col items-center justify-center gap-0.5 rounded-md pointer-coarse:h-tap pointer-coarse:w-tap text-2xs font-bold leading-none ring-1 ring-inset transition hover:brightness-95"
          :class="m.hit ? 'bg-win-solid/15 text-win ring-win-solid/50' : 'bg-loss-solid/15 text-loss ring-loss-solid/50'"
          :title="summary(m)"
        >
          <span aria-hidden="true">J{{ m.matchday }}</span>
          <Icon :icon="m.hit ? 'check' : 'xmark'" class="h-2.5 w-2.5" aria-hidden="true" />
          <span class="sr-only">{{ summary(m) }}</span>
        </RouterLink>
      </li>
    </ol>

    <!-- Sus partidos, el último primero -->
    <ul class="mt-4 divide-y divide-line" :aria-label="`Partidos de ${entry.team.name} con lo que daba la previa`">
      <li v-for="m in shown" :key="m.matchId" class="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
        <span class="w-8 shrink-0 font-figures text-xs font-bold text-slate-500" :title="formatKickoff(m.kickoffAt)">J{{ m.matchday }}</span>
        <RouterLink :to="{ name: 'match', params: { matchId: m.matchId } }" class="flex min-w-0 flex-1 basis-40 items-center gap-2 pointer-coarse:min-h-tap hover:text-accent-400">
          <TeamCrest :src="rival(m).crestUrl" :name="rival(m).name" :short-name="rival(m).shortName" size="xs" />
          <span class="min-w-0 break-words text-sm font-medium leading-snug text-slate-900">vs {{ rival(m).name }}</span>
          <span class="shrink-0 text-2xs text-slate-500">{{ isHome(m) ? 'Casa' : 'Fuera' }}</span>
        </RouterLink>
        <span
          class="inline-flex shrink-0 items-stretch overflow-hidden rounded-md text-2xs font-bold leading-none tabular-nums ring-1 ring-inset"
          :class="resultStyle[teamResult(m, teamId)].ring"
        >
          <span class="grid place-items-center px-1.5" :class="resultStyle[teamResult(m, teamId)].solid" aria-hidden="true">{{ outcomeLabels[teamResult(m, teamId)] }}</span>
          <span class="grid place-items-center px-1.5 py-0.5" :class="resultStyle[teamResult(m, teamId)].soft">
            <span class="sr-only">{{ resultStyle[teamResult(m, teamId)].label }} </span>{{ score(m) }}
          </span>
        </span>
        <span class="flex flex-wrap items-center gap-2 text-xs">
          <span class="text-slate-500">La previa: <strong class="text-slate-800">{{ pickText(m) }}</strong> ({{ percent(m.pickProbability) }})</span>
          <Badge v-if="m.exactScore" tone="blue">Exacto</Badge>
          <Badge :tone="m.hit ? 'green' : 'red'"><Icon :icon="m.hit ? 'check' : 'xmark'" class="mr-1 h-2.5 w-2.5" />{{ m.hit ? 'Acertó' : 'Falló' }}</Badge>
        </span>
      </li>
    </ul>
    <button
      v-if="entry.matches.length > limit"
      type="button"
      class="btn-ghost btn-sm mt-1"
      :aria-expanded="showAll"
      @click="showAll = !showAll"
    >
      <Icon :icon="showAll ? 'chevron-up' : 'chevron-down'" class="mr-1.5 h-3 w-3" />{{ showAll ? `Ver solo las ${limit} últimas` : `Ver las ${entry.matches.length} jornadas` }}
    </button>
  </div>
</template>
