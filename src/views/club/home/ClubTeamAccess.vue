<script setup lang="ts">
import SquadAccessCard from '@/components/squads/SquadAccessCard.vue';
import Badge from '@/components/ui/Badge.vue';
import type { ClubTeamDto } from '@/types/api';
import { licenseStatusLabels, licenseStatusTone } from '@/utils/format';
import ClubTeamWithoutSquad from './ClubTeamWithoutSquad.vue';

/**
 * La plantilla de cada equipo: la lleva su cuerpo técnico y el club la consulta; sin plantilla esta temporada, abrirla.
 * Cada tarjeta se pliega por su cuenta pulsando el nombre del equipo, con o sin plantilla.
 */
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
        :collapse-key="`club.squad.${team.teamId}`"
      >
        <template #badges>
          <Badge :tone="licenseStatusTone[team.license]">Licencia {{ licenseStatusLabels[team.license].toLowerCase() }}</Badge>
          <Badge :tone="team.activeAppointments > 0 ? 'green' : 'amber'">{{ team.activeAppointments }} {{ team.activeAppointments === 1 ? 'técnico vigente' : 'técnicos vigentes' }}</Badge>
        </template>
      </SquadAccessCard>
      <ClubTeamWithoutSquad v-else :team="team" :busy="busy" @open-squad="emit('openSquad', team.teamId)" />
    </template>
  </div>
</template>
