<script setup lang="ts">
import { computed } from 'vue';
import SheetOpenBadge from '@/components/sheet/SheetOpenBadge.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import type { MatchDto } from '@/types/api';
import { awaitingResultHint, formatKickoff, matchDisplayLabels, matchDisplayStatus, outcomeFor, outcomeLabels, outcomeTone } from '@/utils/format';

/** La cabecera del partido: jornada, fecha, campo, estado y marcador, con el equipo de la plantilla resaltado. */
const props = defineProps<{ match: MatchDto; teamId: string }>();
/** Pulsar la marca del acta sin cerrar lleva a la pestaña del acta pública. */
const emit = defineEmits<{ 'open-official': [] }>();

const outcome = computed(() => outcomeFor(props.match, props.teamId));
</script>

<template>
  <div class="card">
    <!-- El título de la página para lectores de pantalla y buscadores: el marcador ya lo dice a la vista. -->
    <h1 class="sr-only">{{ match.homeTeam.name }} {{ match.status === 'Played' ? `${match.homeGoals}-${match.awayGoals}` : 'contra' }} {{ match.awayTeam.name }}</h1>
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <span>Jornada {{ match.matchday }} · {{ formatKickoff(match.kickoffAt) }}<span v-if="match.venue"> · {{ match.venue }}</span></span>
      <span class="flex flex-wrap items-center gap-2">
        <!-- El acta oficial que el árbitro aún no ha cerrado: lleva a la pestaña del acta pública. -->
        <button v-if="match.officialSheetProvisional" type="button" class="max-w-full cursor-pointer" title="Ver el acta pública" @click="emit('open-official')"><SheetOpenBadge long /></button>
        <Badge v-if="outcome" :tone="outcomeTone(outcome)">{{ outcomeLabels[outcome] }}</Badge>
        <Badge :tone="['Played', 'AwaitingResult'].includes(matchDisplayStatus(match)) ? 'slate' : 'blue'" :title="matchDisplayStatus(match) === 'AwaitingResult' ? awaitingResultHint : undefined">{{ matchDisplayLabels[matchDisplayStatus(match)] }}</Badge>
      </span>
    </div>
    <div class="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-center">
      <p class="flex min-w-0 flex-col items-center gap-1.5 break-words text-sm font-semibold sm:text-lg" :class="match.homeTeam.id === teamId ? 'text-own' : 'text-slate-900'">
        <TeamCrest :src="match.homeTeam.crestUrl" :name="match.homeTeam.name" :short-name="match.homeTeam.shortName" size="md" />
        {{ match.homeTeam.name }}
      </p>
      <p class="text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
        <template v-if="match.status === 'Played'">{{ match.homeGoals }} - {{ match.awayGoals }}</template>
        <span v-else class="text-slate-400">vs</span>
      </p>
      <p class="flex min-w-0 flex-col items-center gap-1.5 break-words text-sm font-semibold sm:text-lg" :class="match.awayTeam.id === teamId ? 'text-own' : 'text-slate-900'">
        <TeamCrest :src="match.awayTeam.crestUrl" :name="match.awayTeam.name" :short-name="match.awayTeam.shortName" size="md" />
        {{ match.awayTeam.name }}
      </p>
    </div>
  </div>
</template>
