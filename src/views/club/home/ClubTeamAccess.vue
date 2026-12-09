<script setup lang="ts">
import SquadAccessCard from '@/components/squads/SquadAccessCard.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import type { ClubTeamDto } from '@/types/api';
import { licenseStatusLabels, licenseStatusTone } from '@/utils/format';

/** La plantilla de cada equipo: la lleva su cuerpo técnico y el club la consulta; sin plantilla esta temporada, abrirla. */
defineProps<{ teams: ClubTeamDto[]; busy: boolean }>();
const emit = defineEmits<{ openSquad: [teamId: string] }>();
</script>

<template>
  <div class="mb-6 grid gap-4" :class="teams.length > 1 ? 'lg:grid-cols-2' : ''">
    <template v-for="team in teams" :key="`access-${team.teamId}`">
      <SquadAccessCard
        v-if="team.squadId"
        :squad-id="team.squadId"
        :team-id="team.teamId"
        :team-name="team.teamName"
        :team-short-name="team.teamShortName"
        :crest-url="team.teamCrestUrl"
        :subtitle="team.competitionName ? `${team.competitionName} · ${team.seasonLabel}` : null"
        readonly
      >
        <template #badges>
          <Badge :tone="licenseStatusTone[team.license]">Licencia {{ licenseStatusLabels[team.license].toLowerCase() }}</Badge>
          <Badge :tone="team.activeAppointments > 0 ? 'green' : 'amber'">{{ team.activeAppointments }} {{ team.activeAppointments === 1 ? 'técnico vigente' : 'técnicos vigentes' }}</Badge>
        </template>
      </SquadAccessCard>
      <article v-else class="card flex flex-wrap items-center gap-4">
        <TeamCrest :src="team.teamCrestUrl" :name="team.teamName" :short-name="team.teamShortName" size="lg" />
        <div class="min-w-0 flex-1">
          <p class="eyebrow">Plantilla</p>
          <h2 class="min-w-0 break-words text-lg font-semibold text-slate-900">{{ team.teamName }}</h2>
          <p class="text-sm text-slate-500">
            Todavía no tiene plantilla esta temporada. Ábrela para que tu cuerpo técnico trabaje en ella (fichas, agenda,
            convocatorias, actas internas, vídeos y lesiones); los técnicos que nombres entrarán en la misma y tú la consultarás.
          </p>
        </div>
        <button type="button" class="btn-primary" v-busy="busy" :disabled="busy || !team.seasonId" @click="emit('openSquad', team.teamId)">
          <Icon icon="users" class="mr-1.5 h-3.5 w-3.5" />Abrir plantilla
        </button>
      </article>
    </template>
  </div>
</template>
