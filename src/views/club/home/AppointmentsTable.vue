<script setup lang="ts">
import { computed } from 'vue';
import { groupAppointmentsByTeam } from '@/components/clubs/appointmentGroups';
import StaffRoleTag from '@/components/clubs/StaffRoleTag.vue';
import TeamName from '@/components/teams/TeamName.vue';
import Badge from '@/components/ui/Badge.vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { useSort } from '@/composables/useSort';
import type { AppointmentDto, ClubTeamDto } from '@/types/api';
import { appointmentStatusLabels, appointmentStatusTone, formatDate, formatKickoff } from '@/utils/format';
import { appointmentOrder, newestFirst } from './clubHome';
import EmptyState from '@/components/ui/EmptyState.vue';

/**
 * «Nombramientos»: el cuerpo técnico de cada equipo, para que se siga viendo con muchos equipos (categorías inferiores),
 * todos los equipos del club, también los que aún no tienen a nadie. Cada técnico con su puesto y su equipo en una
 * etiqueta («Fisio · CD Vallobín»). La fila en edición y su fecha van en v-model de la página, que es la que guarda.
 * Con `collapseKey`, se pliega y deja a la vista cuántos técnicos hay vigentes.
 */
const props = defineProps<{ appointments: AppointmentDto[]; teams: ClubTeamDto[]; busy: boolean; copied: string | null; collapseKey?: string | null }>();
const emit = defineEmits<{
  appoint: [teamId: string];
  copy: [appointment: AppointmentDto];
  startEdit: [appointment: AppointmentDto];
  saveValidity: [appointment: AppointmentDto];
  revoke: [appointment: AppointmentDto];
}>();
const editingId = defineModel<string | null>('editingId', { required: true });
const editValidUntil = defineModel<string>('editValidUntil', { required: true });

const rows = computed(() => newestFirst(props.appointments));
type AppointmentSortKey = 'coach' | 'status' | 'validity';
const { sorted: sortedAppointments, sortBy, state } = useSort<AppointmentDto, AppointmentSortKey>(
  rows,
  {
    coach: (a) => a.coachName,
    status: (a) => appointmentOrder[a.status],
    validity: (a) => Date.parse(a.validUntil),
  },
  'status',
  { desc: false, ascendingFirst: ['coach', 'status'] },
);
// El cuerpo técnico de cada equipo, en el orden de «Equipos del club»; el orden de la tabla manda dentro de cada uno.
const appointmentGroups = computed(() => groupAppointmentsByTeam(sortedAppointments.value, props.teams));
const activeCount = computed(() => props.appointments.filter((a) => a.status === 'Active').length);
</script>

<template>
  <PanelCard title="Nombramientos" class="lg:col-span-2" :collapse-key="collapseKey">
    <template #aside>
      <Badge :tone="activeCount > 0 ? 'green' : 'slate'">{{ activeCount }} {{ activeCount === 1 ? 'técnico vigente' : 'técnicos vigentes' }}</Badge>
    </template>
    <EmptyState v-if="appointmentGroups.length === 0" icon="user-check" compact class="mt-2">Todavía no has nombrado a ningún técnico.</EmptyState>
    <div v-else class="mt-3 overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="py-2 pr-3 text-left" label="Técnico" v-bind="state('coach')" @sort="sortBy('coach')" />
            <SortHeader class="py-2 pr-3 text-left" label="Estado" v-bind="state('status')" @sort="sortBy('status')" />
            <SortHeader class="col-md py-2 pr-3 text-left" label="Validez" title="Válido hasta" v-bind="state('validity')" @sort="sortBy('validity')" />
            <!-- relative: el texto oculto se queda dentro de la caja con scroll (absoluto, se saldría y la página desbordaría). -->
            <th class="relative py-2 text-right"><span class="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody v-for="group in appointmentGroups" :key="group.teamId" class="divide-y divide-slate-100" :aria-label="`Cuerpo técnico de ${group.teamName}`">
          <tr class="bg-surface-2">
            <th scope="colgroup" colspan="4" class="px-3 py-2 text-left font-normal normal-case tracking-normal">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div class="min-w-0 flex-1 basis-40">
                  <p class="break-words font-semibold text-slate-900">
                    <TeamName :name="group.teamName" :team-id="group.teamId" :crest-url="group.crestUrl" :short-name="group.teamShortName" size="sm" />
                  </p>
                  <p v-if="group.former || group.subtitle" class="text-xs text-slate-500">{{ group.former ? 'Ya no es del club' : group.subtitle }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <Badge v-if="!group.former" :tone="group.active > 0 ? 'green' : 'amber'">{{ group.active }} {{ group.active === 1 ? 'técnico vigente' : 'técnicos vigentes' }}</Badge>
                  <Badge v-if="group.pending > 0" tone="amber">{{ group.pending }} por canjear</Badge>
                  <button
                    v-if="!group.former"
                    type="button"
                    class="btn-ghost btn-sm"
                    :disabled="!group.canAppoint"
                    :title="group.canAppoint ? `Nombrar a un técnico de ${group.teamName}` : 'Sin temporada en curso: todavía no se puede nombrar a nadie'"
                    @click="emit('appoint', group.teamId)"
                  ><Icon icon="plus" class="h-3 w-3" />Nombrar</button>
                </div>
              </div>
            </th>
          </tr>
          <tr v-if="group.rows.length === 0">
            <td colspan="4" class="py-3 pl-3 text-sm text-slate-500">Sin técnicos nombrados.</td>
          </tr>
          <tr v-for="appointment in group.rows" :key="appointment.id" :class="appointment.status === 'Revoked' || appointment.status === 'Expired' ? 'text-slate-400' : ''">
            <td class="py-2 pl-3 pr-3">
              <p class="font-medium" :class="appointment.status === 'Active' || appointment.status === 'Pending' ? 'text-slate-800' : ''">{{ appointment.coachName }}</p>
              <StaffRoleTag :role="appointment.role" :team-name="group.teamName" :team-short-name="group.teamShortName" :crest-url="group.crestUrl" class="mt-1" />
              <p v-if="(appointment.coachDisplayName && appointment.coachId) || appointment.email" class="mt-1 text-xs text-slate-500">
                <template v-if="appointment.coachDisplayName && appointment.coachId">Cuenta:
                  <RouterLink :to="{ name: 'coach', params: { coachId: appointment.coachId } }" class="font-medium text-accent-400 hover:underline">{{ appointment.coachDisplayName }}</RouterLink></template><template v-else>{{ appointment.email }}</template>
              </p>
            </td>
            <td class="py-2 pr-3">
              <Badge :tone="appointmentStatusTone(appointment.status)">{{ appointmentStatusLabels[appointment.status] }}</Badge>
              <div v-if="appointment.accessCode" class="mt-1 flex items-center gap-2">
                <span class="font-mono text-sm tracking-widest text-slate-800">{{ appointment.accessCode }}</span>
                <button type="button" class="btn-ghost btn-sm px-2 py-0.5" @click="emit('copy', appointment)">{{ copied === appointment.id ? '✓' : 'Copiar' }}</button>
              </div>
              <p v-else-if="appointment.redeemedAt" class="mt-1 text-xs text-slate-500">Canjeado el {{ formatKickoff(appointment.redeemedAt) }}</p>
            </td>
            <td class="col-md py-2 pr-3 whitespace-nowrap">
              <template v-if="editingId === appointment.id">
                <input v-model="editValidUntil" type="date" class="input w-40 px-2 py-1" aria-label="Válido hasta" />
              </template>
              <template v-else>
                <p>{{ formatDate(appointment.validFrom) }} → {{ formatDate(appointment.validUntil) }}</p>
                <p class="text-xs text-slate-500">{{ appointment.seasonLabel }}</p>
              </template>
            </td>
            <td class="py-2 text-right whitespace-nowrap">
              <template v-if="appointment.status === 'Revoked'" />
              <template v-else-if="editingId === appointment.id">
                <button v-busy="busy" type="button" class="btn-primary btn-sm" :disabled="busy" @click="emit('saveValidity', appointment)">Guardar</button>
                <button type="button" class="btn-ghost btn-sm ml-1" @click="editingId = null">Cancelar</button>
              </template>
              <template v-else>
                <button v-busy="busy" type="button" class="btn-ghost btn-sm" :disabled="busy" @click="emit('startEdit', appointment)">Validez</button>
                <button v-busy="busy" type="button" class="btn-ghost-danger btn-sm" :disabled="busy" @click="emit('revoke', appointment)">Revocar</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </PanelCard>
</template>
