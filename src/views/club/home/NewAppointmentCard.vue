<script setup lang="ts">
import { computed } from 'vue';
import TeamName from '@/components/teams/TeamName.vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { AppointmentDto, ClubTeamDto, StaffRole } from '@/types/api';
import { formatDate, staffRoleOptions } from '@/utils/format';
import { appointmentTeamOptions, type AppointmentForm } from './clubHome';

/**
 * «Nombrar a un técnico»: el formulario (en v-model de la página, que lo guarda y elige el equipo desde «Nombrar») y el
 * código de acceso del último nombramiento creado.
 */
const props = defineProps<{
  teams: ClubTeamDto[];
  fieldErrors: Record<string, string[]>;
  busy: boolean;
  lastCreated: AppointmentDto | null;
  copied: string | null;
}>();
const emit = defineEmits<{ submit: []; copy: [appointment: AppointmentDto] }>();
const appointmentForm = defineModel<AppointmentForm>('form', { required: true });

const selectedTeam = computed(() => props.teams.find((t) => t.teamId === appointmentForm.value.teamId) ?? null);
</script>

<template>
  <PanelCard id="nombrar-tecnico" title="Nombrar a un técnico" collapse-key="club.new-appointment" class="scroll-mt-24 self-start">
    <p class="mt-1 text-xs text-slate-500">
      Obtendrás un código de acceso para entregarle. Al canjearlo entra en el cuerpo técnico de la plantilla del equipo
      (se crea si no existe) hasta la fecha de validez, nunca más allá de la temporada.
    </p>
    <form class="mt-4 space-y-3" @submit.prevent="emit('submit')">
      <div>
        <label class="label" for="ap-team">Equipo</label>
        <SearchSelect
          id="ap-team"
          :model-value="appointmentForm.teamId || null"
          placeholder="— Elige un equipo —"
          :options="appointmentTeamOptions(teams)"
          @update:model-value="appointmentForm.teamId = String($event ?? '')"
        />
        <p v-if="fieldErrors.teamId" class="field-error">{{ fieldErrors.teamId[0] }}</p>
      </div>
      <div>
        <label class="label" for="ap-name">Nombre del técnico</label>
        <input id="ap-name" v-model="appointmentForm.coachName" type="text" required maxlength="100" class="input" />
        <p v-if="fieldErrors.coachName" class="field-error">{{ fieldErrors.coachName[0] }}</p>
      </div>
      <div>
        <label class="label" for="ap-email">Email (opcional)</label>
        <input id="ap-email" v-model="appointmentForm.email" type="email" class="input" />
        <p v-if="fieldErrors.email" class="field-error">{{ fieldErrors.email[0] }}</p>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label class="label" for="ap-role">Rol</label>
          <SearchSelect
            id="ap-role"
            :model-value="appointmentForm.role"
            :options="staffRoleOptions"
            @update:model-value="appointmentForm.role = ($event as StaffRole | null) ?? 'HeadCoach'"
          />
        </div>
        <div>
          <label class="label" for="ap-until">Válido hasta</label>
          <input id="ap-until" v-model="appointmentForm.validUntil" type="date" class="input" :max="selectedTeam?.seasonEndsOn ?? undefined" />
          <p class="mt-1 text-xs text-slate-400">Vacío = fin de temporada<template v-if="selectedTeam?.seasonEndsOn"> ({{ formatDate(selectedTeam.seasonEndsOn) }})</template>.</p>
        </div>
      </div>
      <button v-busy="busy" type="submit" class="btn-primary w-full" :disabled="busy || !appointmentForm.teamId || !appointmentForm.coachName.trim()">
        {{ busy ? 'Creando…' : 'Crear nombramiento y código' }}
      </button>
    </form>

    <div v-if="lastCreated?.accessCode" class="mt-4 rounded-xl border border-accent-400/40 bg-brand-500/10 p-4">
      <p class="text-xs font-semibold uppercase tracking-wide text-success">Código de acceso para {{ lastCreated.coachName }}</p>
      <p class="mt-1 font-mono text-2xl font-semibold tracking-[0.3em] text-slate-900">{{ lastCreated.accessCode }}</p>
      <p class="mt-1 text-xs text-slate-600">
        <TeamName :name="lastCreated.teamName" :team-id="lastCreated.teamId" /> · {{ lastCreated.seasonLabel }} · hasta {{ formatDate(lastCreated.validUntil) }}. Con él se da de alta en
        <RouterLink :to="{ name: 'register', query: { code: lastCreated.accessCode } }" class="font-medium underline">Darme de alta</RouterLink>
        o, si ya tiene cuenta, lo canjea desde su panel.
      </p>
      <button type="button" class="btn-secondary btn-sm mt-2" @click="emit('copy', lastCreated)">{{ copied === lastCreated.id ? 'Copiado ✓' : 'Copiar código' }}</button>
    </div>
  </PanelCard>
</template>
