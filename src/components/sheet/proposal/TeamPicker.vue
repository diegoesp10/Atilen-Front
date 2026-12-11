<script setup lang="ts">
import VideoCrop from '@/components/sheet/VideoCrop.vue';
import Badge from '@/components/ui/Badge.vue';
import type { VideoAnalysisPartDto } from '@/types/api';
import { confidenceLabels, samplesOf, sideLabels, teamFixed, teamLetter } from './videoProposal';

/**
 * Cuál de los dos equipos del vídeo es el de la plantilla. Con el acta oficial lo dicen los dorsales y solo se enseña;
 * sin ella, cada equipo es un botón para elegirlo.
 */
defineProps<{
  part: VideoAnalysisPartDto;
  /** El equipo elegido en este vídeo (0 o 1), o ninguno todavía. */
  ourTeam: number | null | undefined;
  teamName: string;
  rivalName: string;
}>();
const emit = defineEmits<{ choose: [team: number] }>();
</script>

<template>
  <fieldset class="mt-4">
    <legend class="label">{{ teamFixed(part) ? 'Los dos equipos del vídeo' : `¿Cuál de los dos es ${teamName}?` }}</legend>
    <p v-if="teamFixed(part)" class="mb-2 text-xs text-slate-500">
      Por los dorsales del acta oficial, {{ teamName }} es el equipo {{ teamLetter(part.suggestedOurTeam!) }}: solo se identifican y se vinculan a
      tu plantilla sus jugadores. {{ rivalName }} es el rival: cuenta para los datos del equipo (posesión, faltas, fueras de juego…), no para tus fichas.
    </p>
    <p v-else class="mb-2 text-xs text-slate-500">El analizador separa a los jugadores por el color de la equipación, pero no sabe de qué club es cada una.</p>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <component
        :is="teamFixed(part) ? 'div' : 'button'"
        v-for="team in part.teams"
        :key="team.index"
        v-bind="teamFixed(part) ? {} : { type: 'button', 'aria-pressed': ourTeam === team.index }"
        class="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-left transition"
        :class="ourTeam === team.index ? 'border-accent-400 bg-brand-500/10' : teamFixed(part) ? 'border-line bg-surface' : 'border-line bg-surface hover:border-brand-400'"
        @click="emit('choose', team.index)"
      >
        <span class="h-9 w-9 shrink-0 rounded-full ring-1 ring-line" :style="{ backgroundColor: team.color ?? 'transparent' }" aria-hidden="true" />
        <span class="min-w-0 flex-1 basis-40">
          <template v-if="teamFixed(part)">
            <span class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-semibold text-slate-900">
              <span class="min-w-0 break-words">{{ ourTeam === team.index ? teamName : rivalName }}</span>
              <Badge :tone="ourTeam === team.index ? 'blue' : 'slate'" class="shrink-0">{{ ourTeam === team.index ? 'Tu equipo' : 'Rival' }}</Badge>
            </span>
            <span class="block text-xs text-slate-500">
              Equipo {{ teamLetter(team.index) }}<template v-if="team.side"> · {{ sideLabels[team.side] }}</template><template v-if="ourTeam === team.index"> · {{ team.players }} {{ team.players === 1 ? 'jugador identificado' : 'jugadores identificados' }}</template><template v-if="team.possessionPct !== null"> · {{ team.possessionPct }} % de posesión<template v-if="team.possessionConfidence"> ({{ confidenceLabels[team.possessionConfidence] }})</template></template>
            </span>
          </template>
          <template v-else>
            <span class="block text-sm font-semibold text-slate-900">
              Equipo {{ teamLetter(team.index) }}<template v-if="team.side"> · {{ sideLabels[team.side] }}</template>
              <Icon v-if="ourTeam === team.index" icon="circle-check" class="ml-1 h-3.5 w-3.5 text-accent-400" />
            </span>
            <span class="block text-xs text-slate-500">{{ team.players }} {{ part.identified ? (team.players === 1 ? 'jugador identificado' : 'jugadores identificados') : (team.players === 1 ? 'jugador seguido' : 'jugadores seguidos') }}<template v-if="team.possessionPct !== null"> · {{ team.possessionPct }} % de posesión<template v-if="team.possessionConfidence"> ({{ confidenceLabels[team.possessionConfidence] }})</template></template></span>
          </template>
        </span>
        <span class="flex shrink-0 flex-wrap gap-1">
          <VideoCrop v-for="sample in samplesOf(part, team.index)" :key="sample.tracklet" :url="sample.cropUrl" :alt="`Jugador del equipo ${teamLetter(team.index)}`" size="sm" />
        </span>
      </component>
    </div>
  </fieldset>
</template>
