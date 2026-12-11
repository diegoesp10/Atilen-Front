<script setup lang="ts">
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import type { ClubTeamDto } from '@/types/api';
import { formatDate, licenseStatusLabels, licenseStatusTone } from '@/utils/format';

/** «Equipos del club»: el primer equipo y sus filiales, con su licencia y sus técnicos vigentes; con más de uno, quitarlos. */
defineProps<{ teams: ClubTeamDto[]; busy: boolean }>();
const emit = defineEmits<{ remove: [teamId: string, teamName: string] }>();
</script>

<template>
  <PanelCard id="equipos" title="Equipos del club" collapse-key="club.teams" class="mb-6 scroll-mt-24">
    <template #aside>
      <span class="text-sm text-slate-500">{{ teams.length === 1 ? '1 equipo' : `${teams.length} equipos` }}</span>
    </template>
    <p class="mt-1 text-xs text-slate-500">
      El primer equipo y sus filiales: la licencia del club los cubre a todos, lleva uno y cada uno más se paga aparte, todos con su espacio de vídeo. Las
      licencias de técnico son una bolsa del club que repartes entre ellos.
    </p>
    <p v-if="teams.length === 0" class="mt-2 text-sm text-slate-500">
      Ningún equipo del proveedor se reconoció con el nombre del club.
    </p>
    <ul v-else class="mt-3 divide-y divide-slate-100">
      <li v-for="team in teams" :key="team.teamId" class="flex flex-wrap items-center gap-3 py-3">
        <TeamCrest :src="team.teamCrestUrl" :name="team.teamName" :short-name="team.teamShortName" />
        <div class="min-w-0 flex-1 basis-48">
          <RouterLink :to="{ name: 'team', params: { teamId: team.teamId } }" class="font-medium text-slate-900 hover:text-accent-400">{{ team.teamName }}</RouterLink>
          <p class="text-xs text-slate-500">
            <template v-if="team.competitionName">{{ team.competitionName }} · {{ team.seasonLabel }}<template v-if="team.seasonEndsOn"> · temporada hasta {{ formatDate(team.seasonEndsOn) }}</template></template>
            <template v-else>Sin temporada en curso en el proveedor</template>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Badge :tone="licenseStatusTone[team.license]" :title="`Licencia ${licenseStatusLabels[team.license].toLowerCase()} · hasta el ${formatDate(team.licenseValidUntil)}`">Licencia {{ licenseStatusLabels[team.license].toLowerCase() }}</Badge>
          <Badge :tone="team.activeAppointments > 0 ? 'green' : 'amber'">{{ team.activeAppointments }} {{ team.activeAppointments === 1 ? 'técnico vigente' : 'técnicos vigentes' }}</Badge>
          <button
            v-if="teams.length > 1"
            v-busy="busy"
            type="button"
            class="btn-ghost-danger btn-sm px-2"
            :disabled="busy"
            @click="emit('remove', team.teamId, team.teamName)"
          >Quitar</button>
        </div>
      </li>
    </ul>
  </PanelCard>
</template>
