<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';
import LicensePanel from '@/components/licensing/LicensePanel.vue';
import Alert from '@/components/ui/Alert.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import VerifiedBadge from '@/components/clubs/VerifiedBadge.vue';
import { useAsync } from '@/composables/useAsync';
import { useSettledScroll } from '@/composables/useSettledScroll';
import { useAuthStore } from '@/stores/auth';
import type { ClubDto } from '@/types/api';
import DashboardSearch from '@/components/search/DashboardSearch.vue';
import RefereesDashboardCard from '@/components/referees/RefereesDashboardCard.vue';
import PreviewAccuracyCard from '@/components/league/PreviewAccuracyCard.vue';
import ReschedulesDashboardCard from '@/components/reschedules/ReschedulesDashboardCard.vue';
import AppointmentsTable from './home/AppointmentsTable.vue';
import ClubFilialsSection from './home/ClubFilialsSection.vue';
import ClubGettingStarted from './home/ClubGettingStarted.vue';
import ClubManagementNav from './home/ClubManagementNav.vue';
import ClubTeamAccess from './home/ClubTeamAccess.vue';
import ClubTeamsSection from './home/ClubTeamsSection.vue';
import NewAppointmentCard from './home/NewAppointmentCard.vue';
import { useAppointments } from './home/useAppointments';
import { useClubActions } from './home/useClubActions';

/**
 * El panel del club: los primeros pasos mientras le falte alguno, los accesos a lo que gestiona, la plantilla de cada equipo, sus filiales y equipos, la licencia y
 * los nombramientos de sus técnicos. Cada tarjeta se pliega pulsando su título y este navegador lo recuerda
 * (`usePanelCollapse`, `tt.panel.club.*`); lo que lleva a algo de dentro (#equipos, «Nombrar») la abre. Las piezas van en `home/`, con lo que se guarda (`useClubActions`) y los
 * nombramientos (`useAppointments`).
 */
const auth = useAuthStore();
const route = useRoute();

const { data, loading, error, run } = useAsync(() => api.clubs.me());
const club = computed<ClubDto | null>(() => data.value);

// Desde la taquilla se llega con #equipos (añadir equipos al club): las secciones se pintan al llegar los datos, así que
// se baja entonces, una vez, a los filiales por añadir si los hay y, si no, a los equipos del club; las tarjetas de
// arriba que llegan después no la empujan fuera de la vista.
const filialsSection = ref<InstanceType<typeof ClubFilialsSection> | null>(null);
const teamsSection = ref<InstanceType<typeof ClubTeamsSection> | null>(null);
const { reveal } = useSettledScroll();
const stopTeamsScroll = watch(club, async (value) => {
  if (!value || route.hash !== '#equipos') return;
  stopTeamsScroll();
  await nextTick();
  const section = (filialsSection.value?.$el ?? teamsSection.value?.$el) as HTMLElement | undefined;
  if (section) reveal(section);
});

const { busy, actionError, notice, fieldErrors, act, openSquad, licenseVersion, addFilial, removeTeam } = useClubActions(data);

const { appointmentForm, lastCreated, createAppointment, appointFor, editingId, editValidUntil, startEdit, saveValidity, revoke, copied, copyCode } =
  useAppointments({ act, reload: run });
</script>

<template>
  <PageHeader :title="club?.name ?? auth.displayName" subtitle="Gestión del club: taquilla, pases, equipos, licencias y nombramientos de sus técnicos. Las plantillas las lleva su cuerpo técnico; tú las consultas.">
    <!-- Como en la ficha de cada equipo: el escudo delante del nombre. Lleva a Configuración, donde se cambia; el enlace
         dice para qué es (en texto para el lector de pantalla, no en un aria-label que choque con las iniciales del escudo
         sin imagen) y el escudo, con el nombre al lado, va sin texto. -->
    <template #leading>
      <RouterLink
        :to="{ name: 'settings' }"
        title="Cambiar el escudo en Configuración"
        class="flex shrink-0 rounded-2xl ring-offset-2 ring-offset-canvas transition-shadow hover:ring-2 hover:ring-brand-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        <TeamCrest :src="auth.clubCrestUrl" :name="club?.name ?? auth.displayName" size="xl" shape="tile" decorative />
        <span class="sr-only">Cambiar el escudo en Configuración</span>
      </RouterLink>
    </template>
    <template v-if="club?.verifiedAt" #title-badge>
      <VerifiedBadge :since="club.verifiedAt" :name="club.name" size="xl" />
    </template>
    <template #actions>
      <DashboardSearch />
    </template>
  </PageHeader>

  <LoadingState v-if="loading && !club" label="Cargando tu club" shape="page" />
  <Alert v-else-if="error" kind="error">{{ error }}</Alert>

  <template v-else-if="club">
    <Alert v-if="actionError" kind="error" class="mb-4">{{ actionError }}</Alert>
    <Alert v-if="notice" kind="success" class="mb-4">{{ notice }}</Alert>

    <!-- Recién llegado: lo que le falta para ponerse en marcha (se va con todo hecho). -->
    <ClubGettingStarted :club="club" :busy="busy" @open-squad="openSquad" />

    <!-- Lo primero al entrar: lo que gestiona el club. Cinco accesos que se apilan si la tarjeta no es ancha (@container). -->
    <ClubManagementNav />

    <!-- La plantilla de cada equipo: la lleva su cuerpo técnico; el club la consulta -->
    <ClubTeamAccess v-if="club.teams.length > 0" :teams="club.teams" :busy="busy" @open-squad="openSquad" />

    <ReschedulesDashboardCard v-if="club.teams.length > 0" collapse-key="club.reschedules" class="mb-6" />
    <RefereesDashboardCard v-if="club.teams.length > 0" collapse-key="club.referees" class="mb-6" />
    <PreviewAccuracyCard collapse-key="club.preview-accuracy" class="mb-6" />

    <!-- Filiales del club publicados después del alta -->
    <ClubFilialsSection v-if="club.availableFilials.length" ref="filialsSection" :filials="club.availableFilials" :busy="busy" @add="addFilial" />

    <!-- Equipos -->
    <ClubTeamsSection ref="teamsSection" :teams="club.teams" :busy="busy" @remove="removeTeam" />

    <LicensePanel :key="licenseVersion" collapse-key="club.license" class="mb-6" />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- Nuevo nombramiento -->
      <NewAppointmentCard
        v-model:form="appointmentForm"
        :teams="club.teams"
        :field-errors="fieldErrors"
        :busy="busy"
        :last-created="lastCreated"
        :copied="copied"
        @submit="createAppointment"
        @copy="copyCode"
      />

      <!-- Nombramientos: el cuerpo técnico de cada equipo -->
      <AppointmentsTable
        v-model:editing-id="editingId"
        v-model:edit-valid-until="editValidUntil"
        :appointments="club.appointments"
        :teams="club.teams"
        :busy="busy"
        :copied="copied"
        collapse-key="club.appointments"
        @appoint="appointFor"
        @copy="copyCode"
        @start-edit="startEdit"
        @save-validity="saveValidity"
        @revoke="revoke"
      />
    </div>
  </template>
</template>
