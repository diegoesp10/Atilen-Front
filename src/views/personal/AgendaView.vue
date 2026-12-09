<script setup lang="ts">
import { computed, defineAsyncComponent, h, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import OwnToolsLocked from '@/components/personal/OwnToolsLocked.vue';
import { useSquadDesks } from '@/components/trainings/squadDesks';
import { teamMarks } from '@/components/trainings/teamMarks';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useAccountLicense } from '@/composables/useAccountLicense';
import { useAsync } from '@/composables/useAsync';
import { useAuthStore } from '@/stores/auth';
import type { SquadSummaryDto } from '@/types/api';
import type { AgendaCalendarItem, AgendaTeamRef } from '@/types/clubAgenda';
import AgendaActions from './agenda/AgendaActions.vue';
import AgendaUpcoming from './agenda/AgendaUpcoming.vue';
import { queryText, upcomingItems } from './agenda/agendaView';
import { useAgendaRange } from './agenda/useAgendaRange';
import { useAgendaWindows } from './agenda/useAgendaWindows';

// El calendario (FullCalendar) va en su propio trozo, con un hueco del alto del mes (o de la lista, en el móvil).
const AgendaCalendar = defineAsyncComponent({
  loader: () => import('@/components/personal/AgendaCalendar.vue'),
  loadingComponent: { render: () => h('div', { class: 'skeleton h-96 rounded-xl sm:h-[39.5rem]', role: 'status', 'aria-label': 'Cargando el calendario…' }) },
  delay: 0,
});
// Las ventanas, la primera vez que se abren.
const PlannedSessionModal = defineAsyncComponent(() => import('@/components/personal/PlannedSessionModal.vue'));
const AgendaPlanChooser = defineAsyncComponent(() => import('@/components/personal/AgendaPlanChooser.vue'));
const TrainingPlanModal = defineAsyncComponent(() => import('@/components/trainings/TrainingPlanModal.vue'));
const TrainingSessionModal = defineAsyncComponent(() => import('@/components/trainings/TrainingSessionModal.vue'));
const ExerciseLibraryModal = defineAsyncComponent(() => import('@/components/trainings/ExerciseLibraryModal.vue'));
const TrialPlayersModal = defineAsyncComponent(() => import('@/components/trainings/TrialPlayersModal.vue'));

/**
 * La Agenda del técnico, la única que tiene: en un calendario, sus sesiones propias (su cuaderno, sin jugadores ni
 * asistencia) y, si forma parte del cuerpo técnico de alguna plantilla, los partidos y los entrenamientos de cada una, con
 * todo lo que antes tenía la pestaña «Agenda» de la plantilla: «Lo próximo» al lado, el entrenamiento que se abre aquí
 * mismo (sus ejercicios y la lista) y, de la plantilla elegida (o la única), su biblioteca de ejercicios y los jugadores a
 * prueba. La asistencia va en su pestaña (AgendaAttendanceView), con la misma plantilla elegida. Con varias plantillas se
 * ven todas juntas o una (`?plantilla=`), y `?sesion=` abre un entrenamiento: así llegan los avisos y las direcciones de
 * la antigua pestaña. Sin plantillas (cuenta sin club), solo lo suyo.
 * Las piezas van en `agenda/`: los días que se piden (`useAgendaRange`), las ventanas (`useAgendaWindows`) y sus cuentas
 * (`agendaView.ts`).
 */
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const license = useAccountLicense();
const squads = computed<SquadSummaryDto[]>(() => auth.coachSquads);
const desks = useSquadDesks();

// El catálogo (tipos, duraciones) y su biblioteca, una vez.
const { data, loading, error } = useAsync(() => Promise.all([api.trainings.catalog(), api.personal.exercises()]), { redirectOnError: false });
const catalog = computed(() => data.value?.[0] ?? null);
const library = computed(() => data.value?.[1] ?? []);

// La plantilla elegida (`?plantilla=`): con una sola, siempre esa; con varias, ninguna es verlas todas juntas.
const several = computed(() => squads.value.length > 1);
const chosen = computed<SquadSummaryDto | null>(() => {
  if (squads.value.length === 1) return squads.value[0]!;
  const id = queryText(route.query.plantilla);
  return squads.value.find((s) => s.id === id) ?? null;
});
const squadOptions = computed(() => [
  { value: '', label: 'Todas', title: 'Tus sesiones y lo de todas tus plantillas' },
  ...squads.value.map((s) => ({ value: s.id, label: s.teamName, title: `${s.competitionName} · ${s.seasonLabel}` })),
]);
function choose(id: string) {
  void router.replace({ query: { ...route.query, plantilla: id || undefined } });
}
const showsSquad = (squad: SquadSummaryDto) => !chosen.value || chosen.value.id === squad.id;

const { upcomingRange, base, pending, onRange, refresh, dropSession, refreshing, entries, loadErrors } = useAgendaRange(squads, showsSquad);

// «Lo próximo»: los entrenamientos y partidos de la ventana de entrada, sea cual sea el tramo del calendario; con todas
// las plantillas juntas, cada cosa con su equipo.
const marks = computed(() => teamMarks(squads.value.map((s) => ({ teamId: s.teamId, name: s.teamName, shortName: s.teamShortName, crestUrl: s.teamCrestUrl }))));
const teamRef = (squad: SquadSummaryDto): AgendaTeamRef => ({
  teamId: squad.teamId,
  squadId: squad.id,
  name: squad.teamName,
  shortName: squad.teamShortName,
  crestUrl: squad.teamCrestUrl,
  mark: marks.value.get(squad.teamId) ?? null,
});
const tagged = computed(() => several.value && !chosen.value);
const next = computed<AgendaCalendarItem[]>(() => upcomingItems(base.value?.squads ?? [], upcomingRange, showsSquad, tagged.value ? teamRef : null));

// La plantilla a la vista (la elegida o la única): su biblioteca y los jugadores a prueba.
const focusDesk = computed(() => desks.deskOf(chosen.value?.id));
const focusCanManage = computed(() => focusDesk.value.detail?.canManage ?? false);
const activeTrials = computed(() => focusDesk.value.trials.filter((t) => !t.promotedSquadPlayerId).length);
watch(chosen, (squad) => { if (squad) void desks.ensure(squad.id); }, { immediate: true });

const {
  sessionOpen,
  editing,
  proposedDate,
  proposedTime,
  chooserOpen,
  chooserSquadsOnly,
  trainingSquad,
  trainingOpen,
  squadLibraryError,
  selectedTraining,
  selectedSquadId,
  libraryOpen,
  trialsOpen,
  sessionMounted,
  chooserMounted,
  trainingMounted,
  selectedMounted,
  libraryMounted,
  trialsMounted,
  openOwn,
  planAt,
  newTrainingHint,
  newTraining,
  openSquadTraining,
  openSession,
  closeTraining,
  openMatch,
  onSaved,
  onDeleted,
  onTrainingCreated,
  calendarSelected,
  onCalendarTraining,
  onListTraining,
  onSelectedTrialsChanged,
  onSelectedPromoted,
  onLibraryChanged,
  onTrialsChanged,
  onTrialsPromoted,
} = useAgendaWindows({ squads, chosen, desks, base, refresh, dropSession });
</script>

<template>
  <OwnToolsLocked v-if="license.locked.value" :individual="license.individual.value" what="Tu agenda" />
  <LoadingState v-else-if="loading && !data" label="Cargando tu agenda" shape="page" />
  <Alert v-else-if="error" kind="error">{{ error }}</Alert>

  <template v-else-if="data">
    <!-- Con varias plantillas: todas juntas o una, con lo suyo (biblioteca y a prueba). -->
    <section v-if="several" class="card mb-4 space-y-2">
      <ChoiceToggle :model-value="chosen?.id ?? ''" :options="squadOptions" label="Plantilla" @update:model-value="choose" />
      <p v-if="!chosen" class="text-xs text-slate-500">Elige una plantilla para ver también su biblioteca de ejercicios y los jugadores a prueba.</p>
    </section>

    <AgendaActions
      :chosen="chosen"
      :has-squads="squads.length > 0"
      :can-manage="focusCanManage"
      :active-trials="activeTrials"
      :new-training-hint="newTrainingHint"
      @library="libraryOpen = true"
      @trials="trialsOpen = true"
      @own="openOwn"
      @new-training="newTraining"
    />

    <Alert v-for="message in loadErrors" :key="message" kind="warning" class="mb-4">{{ message }}</Alert>
    <Alert v-if="squadLibraryError" kind="warning" class="mb-4">{{ squadLibraryError }}</Alert>
    <Alert v-if="chosen && focusDesk.error" kind="warning" class="mb-4">No se ha podido cargar todo lo de {{ chosen.teamName }}: {{ focusDesk.error }}</Alert>

    <!-- min-w-0 en las dos columnas: sin él, la columna se ensancha hasta lo que piden las pestañas del calendario, que así
         nunca pasan al menú y sacan la página de la pantalla en un móvil estrecho. -->
    <div class="grid gap-6" :class="squads.length ? 'xl:grid-cols-[1fr_20rem]' : ''">
      <div class="card min-w-0" :class="refreshing ? 'is-refreshing' : ''">
        <AgendaCalendar
          :entries="entries"
          :with-squads="squads.length > 0"
          :multi-squad="tagged"
          :squads="squads"
          :selected-id="calendarSelected"
          @range="onRange"
          @session="openSession"
          @training="onCalendarTraining"
          @match="openMatch"
          @plan="planAt"
        />
        <p class="mt-1 text-xs text-slate-500">
          <template v-if="squads.length">Pulsa un hueco para preparar ahí una sesión tuya o un entrenamiento, un entrenamiento para preparar sus ejercicios y pasar lista, o un partido para preparar su convocatoria.</template>
          <template v-else>Pulsa un hueco para planificar ahí una sesión, o una sesión para cambiarla. Cuando entres en un club, aquí verás también los partidos y los entrenamientos de tu plantilla.</template>
        </p>
      </div>

      <AgendaUpcoming v-if="squads.length" :items="next" :tagged="tagged" :loading="!base && pending.base > 0" :chosen="chosen" @training="onListTraining" />
    </div>

    <PlannedSessionModal
      v-if="sessionMounted"
      :open="sessionOpen"
      :session="editing"
      :date="editing ? null : proposedDate"
      :time="editing ? null : proposedTime"
      :library="library"
      :catalog="catalog"
      @close="sessionOpen = false"
      @saved="onSaved"
      @deleted="onDeleted"
    />
    <AgendaPlanChooser
      v-if="chooserMounted"
      :open="chooserOpen"
      :squads="squads"
      :date="proposedDate"
      :time="proposedTime"
      :squads-only="chooserSquadsOnly"
      @close="chooserOpen = false"
      @own="openOwn"
      @squad="openSquadTraining"
    />
    <TrainingPlanModal
      v-if="trainingMounted && trainingSquad"
      :open="trainingOpen"
      :squad-id="trainingSquad.id"
      :date="proposedDate"
      :time="proposedTime"
      :library="desks.deskOf(trainingSquad.id).library"
      :catalog="catalog"
      @close="trainingOpen = false"
      @created="onTrainingCreated"
    />
    <TrainingSessionModal
      v-if="selectedMounted && selectedSquadId"
      :open="selectedTraining !== null"
      :squad-id="selectedSquadId"
      :session-id="selectedTraining"
      :library="desks.deskOf(selectedSquadId).library"
      :catalog="catalog"
      :photos="desks.deskOf(selectedSquadId).photos"
      :positions="desks.deskOf(selectedSquadId).positions"
      :trial-players="desks.deskOf(selectedSquadId).trials"
      @close="closeTraining"
      @changed="refresh"
      @trials-changed="onSelectedTrialsChanged"
      @promoted="onSelectedPromoted"
    />
    <ExerciseLibraryModal
      v-if="libraryMounted && chosen"
      :open="libraryOpen"
      :squad-id="chosen.id"
      :exercises="focusDesk.library"
      :exercise-types="catalog?.exerciseTypes ?? []"
      :readonly="!focusCanManage"
      @close="libraryOpen = false"
      @changed="onLibraryChanged"
    />
    <TrialPlayersModal
      v-if="trialsMounted && chosen"
      :open="trialsOpen"
      :squad-id="chosen.id"
      :trial-players="focusDesk.trials"
      :readonly="!focusCanManage"
      @close="trialsOpen = false"
      @changed="onTrialsChanged"
      @promoted="onTrialsPromoted"
    />
  </template>
</template>
