<script setup lang="ts">
import { computed } from 'vue';
import TeamName from '@/components/teams/TeamName.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { CoachClubCoverDto } from '@/types/subscription';
import { formatDate, licenseStatusLabels, licenseStatusTone, staffRoleLabels } from '@/utils/format';
import TeamStorageItem from '../TeamStorageItem.vue';
import { coverAccessLabel } from './subscriptionView';

/**
 * Lo que le toca al técnico de la licencia de un club: hasta cuándo tiene acceso, sus equipos con la función y las fechas
 * de su nombramiento y el espacio de vídeo de cada uno de sus equipos (cada equipo tiene el suyo). Nunca lo que paga el
 * club, el espacio de sus otros equipos ni quién más está en el cuerpo técnico.
 */
const props = defineProps<{ cover: CoachClubCoverDto }>();

const expired = computed(() => props.cover.status === 'Expired');
const fullTeams = computed(() => props.cover.storage.filter((t) => t.full));
const squadLink = (squadId: string) => ({ name: 'squad', params: { squadId } });
</script>

<template>
  <section class="card" :aria-labelledby="`cover-${cover.clubId}`">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="eyebrow">Te cubre la licencia de</p>
        <h2 :id="`cover-${cover.clubId}`" class="mt-1 break-words text-lg font-bold text-slate-900">{{ cover.clubName }}</h2>
      </div>
      <Badge :tone="licenseStatusTone[cover.status]">{{ licenseStatusLabels[cover.status] }}</Badge>
    </div>

    <Alert v-if="expired" kind="warning" class="mt-3">{{ coverAccessLabel(cover) }}</Alert>
    <p v-else class="mt-2 text-sm text-slate-600">
      <Icon icon="calendar-check" class="mr-1.5 h-3.5 w-3.5 text-slate-400" />{{ coverAccessLabel(cover) }}
    </p>

    <h3 class="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ cover.teams.length === 1 ? 'Tu equipo' : 'Tus equipos' }}</h3>
    <ul class="mt-2 space-y-2">
      <li
        v-for="team in cover.teams"
        :key="team.squadId"
        class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-line bg-surface-2 px-3 py-2"
      >
        <div class="min-w-0">
          <TeamName :name="team.teamName" :crest-url="team.teamCrestUrl" :team-id="team.teamId" size="sm" class="min-w-0" />
          <p class="mt-0.5 text-xs text-slate-500">
            <template v-if="team.role">{{ staffRoleLabels[team.role] }}<template v-if="team.validUntil"> · nombrado hasta el {{ formatDate(team.validUntil) }}</template></template>
            <template v-else>En el cuerpo técnico</template>
          </p>
        </div>
        <RouterLink v-if="!expired" :to="squadLink(team.squadId)" class="tap-target shrink-0 text-sm font-medium text-accent-400 hover:underline">Abrir la plantilla</RouterLink>
      </li>
    </ul>

    <div class="mt-5">
      <div class="flex items-center gap-1">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ cover.storage.length === 1 ? 'Vídeos guardados de tu equipo' : 'Vídeos guardados de tus equipos' }}</h3>
        <InfoTip label="De quién es el espacio de vídeo">
          Cada equipo tiene el suyo, que pone la licencia del club y solo amplía el club. Lleno, ese equipo no sube más vídeos hasta
          que se borre alguno o el club lo amplíe.
        </InfoTip>
      </div>
      <ul class="mt-2 space-y-2">
        <li v-for="team in cover.storage" :key="team.teamId">
          <TeamStorageItem :team="team" />
        </li>
      </ul>
      <p v-if="fullTeams.length" class="mt-1.5 text-xs text-danger">No caben más vídeos: pídele al club que libere espacio o lo amplíe.</p>
    </div>
  </section>
</template>
