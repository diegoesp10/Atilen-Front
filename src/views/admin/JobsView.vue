<script setup lang="ts">
import { computed, defineAsyncComponent, h, ref, watch, type Component } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ResponsiveTabs from '@/components/ui/ResponsiveTabs.vue';
import Alert from '@/components/ui/Alert.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type LicensesPanelComponent from '@/components/admin/LicensesPanel.vue';
import type ClubInvitationsPanelComponent from '@/components/admin/ClubInvitationsPanel.vue';
import { useAdminSessionStore } from '@/stores/adminSession';
import AdminLogin from './jobs/AdminLogin.vue';
import JobCard from './jobs/JobCard.vue';
import JobRunsTable from './jobs/JobRunsTable.vue';
import ScrapeRequestsTable from './jobs/ScrapeRequestsTable.vue';
import ScrapeSourcesTable from './jobs/ScrapeSourcesTable.vue';
import { EXPIRED_SESSION, adminTabOf, adminTabs as tabs, type AdminTab } from './jobs/jobsView';
import { useJobsOverview } from './jobs/useJobsOverview';
import { useJobsTables } from './jobs/useJobsTables';

/**
 * Página oculta del administrador (/jobs, sin enlace en el menú): cuándo y cómo se han actualizado los datos, las
 * llamadas reales a cada web externa y el lanzamiento a mano de cada trabajo. Su sesión dura lo que la pestaña y no
 * convive con la de una cuenta: entrar aquí cierra la del club, técnico o jugador (stores/adminSession).
 */
// Cada apartado se descarga al abrirlo: el acceso y «Trabajos y scrapeos», con los que se entra, no cargan el código de
// los demás. Mientras baja, desde el primer momento, el indicador de carga en su sitio.
function panel<T extends Component>(loader: () => Promise<{ default: T }>) {
  return defineAsyncComponent({ loader, loadingComponent: () => h(LoadingState, { label: 'Abriendo el apartado', shape: 'page' }), delay: 0 });
}
const ClubInvitationsPanel = panel(() => import('@/components/admin/ClubInvitationsPanel.vue'));
const PilotRequestsPanel = panel(() => import('@/components/admin/PilotRequestsPanel.vue'));
const LicensesPanel = panel(() => import('@/components/admin/LicensesPanel.vue'));
const PassEarningsPanel = panel(() => import('@/components/admin/PassEarningsPanel.vue'));
const PassHistoryPanel = panel(() => import('@/components/admin/PassHistoryPanel.vue'));
const AuditLogPanel = panel(() => import('@/components/admin/AuditLogPanel.vue'));
const ModerationPanel = panel(() => import('@/components/admin/ModerationPanel.vue'));
const LicensingSettingsPanel = panel(() => import('@/components/admin/LicensingSettingsPanel.vue'));
const AnalyticsPanel = panel(() => import('@/components/admin/AnalyticsPanel.vue'));
const LiveDownloadsPanel = panel(() => import('@/components/admin/LiveDownloadsPanel.vue'));
const PresencePanel = panel(() => import('@/components/admin/PresencePanel.vue'));
const CookiesAdminPanel = panel(() => import('@/components/admin/CookiesAdminPanel.vue'));
const InjuryTypesAdminPanel = panel(() => import('@/components/admin/InjuryTypesAdminPanel.vue'));
const BodySitesAdminPanel = panel(() => import('@/components/admin/BodySitesAdminPanel.vue'));
const VideosAdminPanel = panel(() => import('@/components/admin/VideosAdminPanel.vue'));
const FederationContactsPanel = panel(() => import('@/components/admin/FederationContactsPanel.vue'));
const ClubVerificationsPanel = panel(() => import('@/components/admin/ClubVerificationsPanel.vue'));
const EmailAdminPanel = panel(() => import('@/components/admin/EmailAdminPanel.vue'));
const PreviewAccuracyAdminPanel = panel(() => import('@/components/admin/PreviewAccuracyAdminPanel.vue'));

const admin = useAdminSessionStore();
const session = computed(() => admin.session);

const route = useRoute();
const router = useRouter();
// El apartado va en la URL (?apartado=): los correos al administrador llevan al suyo y recargar no lo pierde.
const tab = ref<AdminTab>(adminTabOf(route.query.apartado));
// En «Lesiones», los dos catálogos: los tipos y los sitios del cuerpo por los que preguntan.
const injuryCatalog = ref<'types' | 'sites'>('types');
const injuryCatalogOptions = [
  { value: 'types' as const, label: 'Tipos de lesión' },
  { value: 'sites' as const, label: 'Sitios del cuerpo' },
];
// Trabajo que se acaba de lanzar: «Descargas en directo» se abre en su apartado.
const focus = ref<string | null>(null);
const licensesPanel = ref<InstanceType<typeof LicensesPanelComponent> | null>(null);
// Una invitación creada desde una solicitud de piloto aparece enseguida en la lista de invitaciones.
const invitationsPanel = ref<InstanceType<typeof ClubInvitationsPanelComponent> | null>(null);
const loginError = ref<string | null>(null);
// El usuario sigue escrito si la sesión caduca y hay que volver a entrar.
const loginUser = ref('');

const {
  data,
  loading,
  error,
  provider,
  launching,
  launchMessage,
  markingAll,
  jobTitles,
  runsById,
  pendingRuns,
  ingester,
  load,
  reset,
  launch,
  reload,
  markAllSeen,
  onSyncLaunched,
} = useJobsOverview({ session, onExpired: expire, onWatchLive: watchLive });
const { sortedSources, sortSources, sourceSortState, sortedRuns, sortRuns, runSortState, sortedRequests, sortRequests, requestSortState } =
  useJobsTables(data, jobTitles, runsById);

function logout(message: string | null = null) {
  reset();
  admin.end();
  loginError.value = message;
}

function expire() {
  logout(EXPIRED_SESSION);
}

function watchLive(job: string) {
  tab.value = 'live';
  focus.value = job;
}

watch(tab, (value) => {
  if (value !== 'live') focus.value = null;
  if (adminTabOf(route.query.apartado) !== value) void router.replace({ query: { ...route.query, apartado: value === 'jobs' ? undefined : value } });
});
watch(
  () => route.query.apartado,
  (value) => (tab.value = adminTabOf(value)),
);
</script>

<template>
  <AdminLogin v-if="!session" v-model:error="loginError" v-model:user-name="loginUser" @started="load()" />

  <template v-else>
    <!-- Actualizar, Configuración (el administrador no tiene perfil), Apariencia, Idioma y Cerrar sesión van en el menú
         «Administrador» de la cabecera. -->
    <PageHeader title="Administración" :subtitle="`Scrapeos, licencias y altas de clubes. Sesión de ${session.userName}.`" />

    <ResponsiveTabs
      :items="tabs.map((item) => ({ key: item.value, label: item.label }))"
      :model-value="tab"
      label="Apartados de la administración"
      variant="pills"
      class="mb-6"
      @update:model-value="(key) => (tab = key as AdminTab)"
    />

    <div v-if="tab === 'licenses'" class="space-y-6">
      <LicensingSettingsPanel :token="session.token" @saved="licensesPanel?.load()" @unauthorized="expire" />
      <LicensesPanel ref="licensesPanel" :token="session.token" @unauthorized="expire" />
      <PassEarningsPanel :token="session.token" @unauthorized="expire" />
    </div>
    <PassHistoryPanel v-else-if="tab === 'passes'" :token="session.token" @unauthorized="expire" />
    <AuditLogPanel v-else-if="tab === 'audit'" :token="session.token" @unauthorized="expire" />
    <VideosAdminPanel v-else-if="tab === 'videos'" :token="session.token" @unauthorized="expire" />
    <div v-else-if="tab === 'live'" class="space-y-4">
      <Alert v-if="launchMessage" kind="success">{{ launchMessage }}</Alert>
      <LiveDownloadsPanel :token="session.token" :focus="focus" @unauthorized="expire" />
    </div>
    <PreviewAccuracyAdminPanel v-else-if="tab === 'preview'" :token="session.token" @live="watchLive('preview-accuracy')" @unauthorized="expire" />
    <PresencePanel v-else-if="tab === 'presence'" :token="session.token" @unauthorized="expire" />
    <div v-else-if="tab === 'invitations'" class="space-y-6">
      <PilotRequestsPanel :token="session.token" @unauthorized="expire" @invited="invitationsPanel?.load()" />
      <ClubInvitationsPanel ref="invitationsPanel" :token="session.token" @unauthorized="expire" />
      <ClubVerificationsPanel :token="session.token" @unauthorized="expire" />
    </div>
    <AnalyticsPanel v-else-if="tab === 'analytics'" :token="session.token" @unauthorized="expire" />
    <ModerationPanel v-else-if="tab === 'moderation'" :token="session.token" @unauthorized="expire" />
    <CookiesAdminPanel v-else-if="tab === 'cookies'" :token="session.token" @unauthorized="expire" />
    <FederationContactsPanel v-else-if="tab === 'federation'" :token="session.token" @unauthorized="expire" />
    <EmailAdminPanel v-else-if="tab === 'email'" :token="session.token" @unauthorized="expire" />
    <div v-else-if="tab === 'injuries'" class="space-y-4">
      <ChoiceToggle v-model="injuryCatalog" :options="injuryCatalogOptions" label="Qué catálogo" />
      <InjuryTypesAdminPanel v-if="injuryCatalog === 'types'" :token="session.token" @unauthorized="expire" />
      <BodySitesAdminPanel v-else :token="session.token" @unauthorized="expire" />
    </div>

    <template v-else>
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <Alert v-if="launchMessage" kind="success" class="mb-4">{{ launchMessage }}</Alert>
      <LoadingState v-if="loading && !data" label="Cargando los trabajos" shape="page" />

      <div v-if="data" class="space-y-6">
        <p v-if="ingester" class="flex items-start gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-slate-700">
          <Icon icon="database" class="mt-0.5 h-3.5 w-3.5 shrink-0" :class="ingester.tone === 'green' ? 'text-success' : ingester.tone === 'amber' ? 'text-warning' : 'text-brand-400'" />
          <span><strong class="text-slate-900">Datos reales.</strong> {{ ingester.text }}</span>
        </p>
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <JobCard
            v-for="job in data.jobs"
            :key="job.name"
            :job="job"
            :token="session.token"
            :launching="launching"
            :reload="reload"
            @launch="launch"
            @watch-live="watchLive"
            @sync-launched="onSyncLaunched"
            @unauthorized="expire"
          />
        </div>

        <ScrapeSourcesTable :sources="sortedSources" :sort-state="sourceSortState" @sort="sortSources" />

        <JobRunsTable
          :runs="sortedRuns"
          :sort-state="runSortState"
          :job-titles="jobTitles"
          :pending-runs="pendingRuns"
          :marking-all="markingAll"
          :token="session.token"
          :reload="reload"
          @sort="sortRuns"
          @mark-all-seen="markAllSeen"
          @unauthorized="expire"
        />

        <ScrapeRequestsTable
          v-model:provider="provider"
          :requests="sortedRequests"
          :sort-state="requestSortState"
          :sources="data.sources"
          :runs-by-id="runsById"
          :job-titles="jobTitles"
          @sort="sortRequests"
        />
      </div>
    </template>
  </template>
</template>
