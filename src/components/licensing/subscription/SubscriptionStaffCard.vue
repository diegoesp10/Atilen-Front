<script setup lang="ts">
import { computed } from 'vue';
import StaffRoleTag from '@/components/clubs/StaffRoleTag.vue';
import StaffSeatsCounter from '@/components/licensing/StaffSeatsCounter.vue';
import TeamName from '@/components/teams/TeamName.vue';
import Badge from '@/components/ui/Badge.vue';
import type { ClubLicenseDto } from '@/types/api';
import type { SubscriptionSeatDto } from '@/types/subscription';
import { appointmentStatusLabels, appointmentStatusTone, formatDate, staffCountLabel } from '@/utils/format';
import { isSubscribed } from '../plans';
import { seatsByTeam } from './subscriptionView';

/**
 * Los equipos que cubre la licencia del club y quién ocupa cada licencia de técnico en cada uno: los nombramientos de la
 * temporada, ya canjeados (con enlace a su perfil) o pendientes de canjear, que ocupan su plaza igual, cada uno con su
 * puesto y su equipo («Fisio · CD Vallobín»). Arriba, el contador de plazas. Se nombra desde «Mi club».
 */
const props = defineProps<{ license: ClubLicenseDto; seats: SubscriptionSeatDto[] }>();

const groups = computed(() => seatsByTeam(props.license.teams, props.seats));
const full = computed(() => props.license.status !== 'Expired' && props.license.staffInUse >= props.license.staffLimit);
const appointLink = { name: 'home', hash: '#nombrar-tecnico' };
// Con la bolsa llena, qué hace falta para nombrar a otro: más licencias, reactivar la renovación o contratar.
const fullHint = computed(() => {
  if (isSubscribed(props.license)) return 'Para nombrar a otro, añade licencias de técnico en «Técnicos y facturación».';
  return props.license.contracted
    ? 'Reactiva la renovación para poder añadir más técnicos.'
    : 'Contrata la licencia de club para poder añadir más técnicos.';
});
</script>

<template>
  <section class="card" aria-labelledby="subscription-staff">
    <h2 id="subscription-staff" class="font-semibold text-slate-900">Equipos y cuerpo técnico</h2>
    <StaffSeatsCounter :used="license.staffInUse" :limit="license.staffLimit" class="mt-3 sm:max-w-sm" />

    <p v-if="groups.length === 0" class="mt-4 text-sm text-slate-500">Todavía no tienes ningún equipo en la licencia.</p>
    <ul v-else class="mt-4 grid grid-cols-1 gap-3" :class="groups.length > 1 ? 'xl:grid-cols-2' : ''">
      <li v-for="group in groups" :key="group.team.teamId" class="min-w-0 rounded-xl border border-line bg-surface-2 p-4">
        <div class="flex min-w-0 items-center justify-between gap-3">
          <TeamName :name="group.team.teamName" :crest-url="group.team.teamCrestUrl" :team-id="group.team.teamId" size="sm" class="min-w-0 font-semibold" />
          <span class="shrink-0 text-xs text-slate-500">{{ staffCountLabel(group.seats.length) }}</span>
        </div>
        <p v-if="group.seats.length === 0" class="mt-3 text-xs text-slate-500">Sin técnicos nombrados esta temporada.</p>
        <ul v-else class="mt-3 divide-y divide-line">
          <li v-for="seat in group.seats" :key="seat.appointmentId" class="flex items-center justify-between gap-3 py-2">
            <div class="min-w-0 flex-1">
              <RouterLink
                v-if="seat.coachId"
                :to="{ name: 'coach', params: { coachId: seat.coachId } }"
                class="break-words text-sm font-medium text-slate-900 hover:text-accent-400"
              >{{ seat.coachName }}</RouterLink>
              <p v-else class="break-words text-sm font-medium text-slate-900">{{ seat.coachName }}</p>
              <StaffRoleTag :role="seat.role" :team-name="group.team.teamName" :crest-url="group.team.teamCrestUrl" class="mt-1" />
              <p class="mt-1 text-xs text-slate-500">Hasta el {{ formatDate(seat.validUntil) }}</p>
            </div>
            <Badge :tone="appointmentStatusTone(seat.status)" class="shrink-0">{{ appointmentStatusLabels[seat.status] }}</Badge>
          </li>
        </ul>
      </li>
    </ul>

    <p v-if="full" class="mt-4 text-sm text-slate-500">{{ fullHint }}</p>
    <p v-else class="mt-4 text-sm">
      <RouterLink :to="appointLink" class="tap-target font-medium text-accent-400 hover:underline">Nombrar a un técnico</RouterLink>
    </p>
  </section>
</template>
