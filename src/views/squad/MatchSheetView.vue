<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import TeamMatchStatsCard from '@/components/sheet/TeamMatchStatsCard.vue';
import VideoProposalPanel from '@/components/sheet/VideoProposalPanel.vue';
import { sheetOpenHint } from '@/components/sheet/sheetOpen';
import { callUpClosed } from '@/components/trainings/callUpState';
import { useLazyMount } from '@/composables/useLazyMount';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import RatingInfo from '@/components/sheet/RatingInfo.vue';
import FitBox from '@/components/ui/FitBox.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import GroupByPositionToggle from '@/components/ui/GroupByPositionToggle.vue';
import ResponsiveTabs from '@/components/ui/ResponsiveTabs.vue';
import type { TabItem } from '@/components/ui/tabs';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useAsync } from '@/composables/useAsync';
import { useBackFallback } from '@/composables/useBackFallback';
import { useTimeReached } from '@/composables/useTimeReached';
import { useGroupByPosition } from '@/composables/usePositionGrouping';
import { useAuthStore } from '@/stores/auth';
import { formatKickoff, opponentLabel, suggestionStatusLabels, suggestionStatusTone } from '@/utils/format';
import { downloadPaperSheet } from '@/utils/paperSheet';
import { opponentOf } from '@/utils/crests';
import { useViewer } from '@/composables/useViewer';
import FieldCopyNotice from './match-sheet/FieldCopyNotice.vue';
import MatchScoreCard from './match-sheet/MatchScoreCard.vue';
import OfficialSheetNotices from './match-sheet/OfficialSheetNotices.vue';
import RivalAccessCard from './match-sheet/RivalAccessCard.vue';
import SheetCards from './match-sheet/SheetCards.vue';
import SheetSyncNotices from './match-sheet/SheetSyncNotices.vue';
import SheetTable from './match-sheet/SheetTable.vue';
import { fitSteps, type SheetGridProps } from './match-sheet/sheetGrid';
import { grouped, type Row } from './match-sheet/sheetRows';
import { useFieldCopy } from './match-sheet/useFieldCopy';
import { useInternalSheet } from './match-sheet/useInternalSheet';
import { useMatchReschedule } from './match-sheet/useMatchReschedule';
import { useRivalAccess } from './match-sheet/useRivalAccess';
import { useSheetSort } from './match-sheet/useSheetSort';
import { useSheetSuggestions } from './match-sheet/useSheetSuggestions';

// Cada pestaña y cada ventana se descarga cuando se abre; la pestaña con la que llega la página se pide ya, a la vez que
// el acta, para no esperar a que llegue.
const panelLoaders = {
  partido: () => import('@/components/sheet/OfficialSheetPanel.vue'),
  convocatoria: () => import('@/components/trainings/MatchCallUpPanel.vue'),
  comparador: () => import('@/components/sheet/SheetComparison.vue'),
  video: () => import('@/components/videos/MatchVideos.vue'),
  pases: () => import('@/components/passes/MatchPassesPanel.vue'),
  arbitros: () => import('@/components/referees/MatchOfficialsPanel.vue'),
  previa: () => import('@/components/matches/MatchPreview.vue'),
  horario: () => import('@/components/reschedules/RescheduleChannel.vue'),
};
const OfficialSheetPanel = defineAsyncComponent(panelLoaders.partido);
const MatchCallUpPanel = defineAsyncComponent(panelLoaders.convocatoria);
const SheetComparison = defineAsyncComponent(panelLoaders.comparador);
const MatchVideos = defineAsyncComponent(panelLoaders.video);
const MatchPassesPanel = defineAsyncComponent(panelLoaders.pases);
const MatchOfficialsPanel = defineAsyncComponent(panelLoaders.arbitros);
const MatchPreview = defineAsyncComponent(panelLoaders.previa);
const RescheduleChannel = defineAsyncComponent(panelLoaders.horario);
const RequestAccessModal = defineAsyncComponent(() => import('@/components/passes/RequestAccessModal.vue'));
const PlayerNoteModal = defineAsyncComponent(() => import('@/components/sheet/PlayerNoteModal.vue'));
const SuggestPerformanceModal = defineAsyncComponent(() => import('@/components/suggestions/SuggestPerformanceModal.vue'));

const props = defineProps<{ squadId: string; matchId: string }>();
useBackFallback(() => ({ to: { name: 'squad-matches', params: { squadId: props.squadId } }, label: 'Volver a los partidos de la plantilla' }));

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { isAdmin } = useViewer();

// Sin conexión, el acta interna preparada en este móvil (o con algo sin enviar).
const fieldCopy = useFieldCopy(props);
const { data, loading, error } = useAsync(fieldCopy.loadSheet);
const initialTab = route.query.tab;
if (typeof initialTab !== 'string') void panelLoaders.partido();
else if (initialTab in panelLoaders) void panelLoaders[initialTab as keyof typeof panelLoaders]();
// Lo que pide la pestaña abierta solo depende de la URL: sale ya, a la vez que el acta, y no cuando esta llega. Los campos
// de la liga solo los usa quien prepara la convocatoria (el club y su cuerpo técnico).
if (typeof initialTab !== 'string' || initialTab === 'partido') api.prefetch.officialSheet(props.matchId);
else if (initialTab === 'convocatoria') {
  api.prefetch.squad(props.squadId);
  api.prefetch.callUp(props.squadId, props.matchId);
  if (auth.isClub || auth.isCoach) api.prefetch.grounds(props.squadId);
}

/** «partido» es el acta pública (federación); «interna», la que rellena el cuerpo técnico. */
type Tab = 'partido' | 'convocatoria' | 'interna' | 'comparador' | 'video' | 'pases' | 'arbitros' | 'previa' | 'horario';
const tabs: { id: Tab; label: string }[] = [
  { id: 'partido', label: 'Acta del partido' },
  { id: 'convocatoria', label: 'Convocatoria' },
  { id: 'interna', label: 'Acta interna' },
  { id: 'comparador', label: 'Comparador' },
  { id: 'video', label: 'Vídeo' },
  { id: 'pases', label: 'Pases' },
  { id: 'arbitros', label: 'Árbitros' },
  { id: 'previa', label: 'Previa' },
  { id: 'horario', label: 'Cambio de horario' },
];
// La previa es para el cuerpo técnico y el club del equipo (y el administrador, que solo mira); los jugadores no la ven.
const canPrepare = computed(() =>
  !!data.value && (isAdmin.value || data.value.canEdit || data.value.squad.myRole !== null || !!auth.club?.teams.some((team) => team.teamId === data.value!.squad.teamId)),
);
// Jugado y con la fecha ya pasada: lo de después del partido (vídeo, pases y árbitros) solo existe entonces.
const matchOver = computed(() =>
  !!data.value && data.value.match.status === 'Played' && new Date(data.value.match.kickoffAt).getTime() <= Date.now(),
);
const afterMatch: Tab[] = ['video', 'pases', 'arbitros'];
// Empezado (a su hora, o en juego o jugado según la liga), sin esperar al resultado: el acta interna se va rellenando
// mientras se juega y el comparador espera al acta oficial. Cambia sola a la hora, con la página abierta.
const kickoffReached = useTimeReached(() => data.value?.match.kickoffAt);
const matchStarted = computed(() => {
  const status = data.value?.match.status;
  return status === 'Played' || status === 'InProgress' || (status === 'Scheduled' && kickoffReached.value);
});
const fromKickoff: Tab[] = ['interna', 'comparador'];
// Antes del partido, el cuerpo técnico ve ya el acta interna (sin escribir) para prepararla en el móvil: se abre sola.
const internalBeforeKickoff = computed(() => !!data.value?.opensAt);
// Lo que se escribe en la plantilla (subir el vídeo, pedir su análisis) es solo del cuerpo técnico vigente; el club lo consulta.
const isStaff = computed(() => !!data.value && data.value.squad.myRole !== null && !isAdmin.value);
// La convocatoria, antes y después del partido, para los mismos que la agenda: la prepara el cuerpo técnico, el club la
// consulta, la ven y la firman los jugadores de la plantilla y el administrador solo mira.
const seesCallUp = computed(() => canPrepare.value || auth.playerSquad?.squadId === props.squadId);
// Al equipo arbitral lo puntúan el club y su cuerpo técnico; los jugadores no lo ven.
const canRateReferees = computed(() => canPrepare.value && (auth.isClub || auth.isCoach) && !isAdmin.value);
// Los pases (quién de fuera ve el acta interna y el vídeo de este partido) los dan el club y su cuerpo técnico.
const canGivePasses = computed(() => canPrepare.value && (auth.isClub || auth.isCoach) && !isAdmin.value);
const { rival, rivalRequestable, requestingRival, requestPreferVideo, rivalAccessState, requestRival, onRivalRequested } =
  useRivalAccess(props, matchOver, canGivePasses);

const visibleTabs = computed(() =>
  tabs.filter((t) =>
    (t.id !== 'previa' || canPrepare.value) && (t.id !== 'arbitros' || canRateReferees.value) && (t.id !== 'pases' || canGivePasses.value)
      && (t.id !== 'convocatoria' || seesCallUp.value) && (t.id !== 'horario' || seesReschedule.value)
      && (matchOver.value || !afterMatch.includes(t.id))
      && (matchStarted.value || !fromKickoff.includes(t.id) || (t.id === 'interna' && internalBeforeKickoff.value))),
);
// El cambio de horario, antes del partido, para el club y el cuerpo técnico (el administrador solo mira); los jugadores no
// lo ven.
const seesReschedule = computed(() => canPrepare.value && !matchOver.value);
const { rescheduleView, rescheduleAwaiting, rescheduleTab } = useMatchReschedule(props, seesReschedule);
// La convocatoria del próximo partido sin enviar: quien la prepara lo ve en toda la página, no solo en su pestaña. La
// pestaña lo cuenta cuando se envía (sin volver a pedir la página).
const callUpSent = ref(false);
const callUpDue = computed(() => !!data.value?.callUpDue && !callUpSent.value);
// La pestaña de la convocatoria dice cómo está: con candado si el partido ya ha empezado (se ve, pero ya no se toca) y
// con el aviso si es la del próximo partido y falta enviarla.
const tabItems = computed<TabItem[]>(() =>
  visibleTabs.value.map((t) => {
    if (t.id === 'partido' && data.value?.match.officialSheetProvisional) return { key: t.id, label: t.label, icon: 'hourglass-half', title: sheetOpenHint };
    if (t.id === 'horario') return rescheduleTab({ key: t.id, label: t.label });
    if (t.id !== 'convocatoria' || !data.value) return { key: t.id, label: t.label };
    if (callUpClosed(data.value.match)) return { key: t.id, label: t.label, icon: 'lock', title: 'El partido ya ha empezado: la convocatoria se ve, pero ya no se cambia ni se firma' };
    if (callUpDue.value) return { key: t.id, label: t.label, icon: 'triangle-exclamation', title: 'Es el próximo partido y la convocatoria todavía no está enviada' };
    return { key: t.id, label: t.label };
  }),
);
// Sin conexión, con el acta del móvil, directamente en el acta interna: lo demás necesita conexión. Abierta así, se queda
// en el acta interna también cuando vuelve la cobertura. Mientras se juega, el cuerpo técnico entra en el acta interna, y
// antes del partido, quien lo prepara, en la previa.
const defaultTab = computed<Tab>(() => {
  if (openedWithCopy.value && visibleTabs.value.some((t) => t.id === 'interna')) return 'interna';
  if (matchOver.value) return 'partido';
  if (isStaff.value && matchStarted.value) return 'interna';
  return canPrepare.value ? 'previa' : 'partido';
});
const tab = computed<Tab>(() => visibleTabs.value.find((t) => t.id === route.query.tab)?.id ?? defaultTab.value);
const selectTab = (id: Tab) => void router.replace({ query: { ...route.query, pase: undefined, tab: id === defaultTab.value ? undefined : id } });
// Desde el vídeo (recién subido o ya en la lista): a la pestaña de pases con el formulario marcado para el vídeo.
const passPreset = computed(() => (route.query.pase === 'video' ? 'video' : null));
const shareVideo = () => void router.replace({ query: { ...route.query, tab: 'pases', pase: 'video' } });
// Desde el vídeo: a la sección «Del vídeo» del acta interna, donde se pide el análisis y se vuelca la propuesta.
async function goToVideoProposal() {
  selectTab('interna');
  await nextTick();
  document.getElementById('video-proposal')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// El acta interna: su estado vive aquí, y no en su pestaña, para que lo escrito sin guardar siga al volver de otra.
const {
  rows,
  canEdit,
  opensAt,
  unsaved,
  playedRows,
  hasCallUp,
  inSheet,
  sheetRows,
  calledCount,
  addable,
  addPlayer,
  hasOfficialLines,
  officialPending,
  officialChanged,
  officialFill,
  applyOfficial,
  officialUnmatched,
  playedNotInOfficial,
  saving,
  saved,
  saveError,
  lineErrors,
  pending,
  offline,
  recoveredAt,
  conflicts,
  savedAt,
  keepMine,
  takeSaved,
  onVideoApplied,
  reset,
  save,
  withVideoActions,
} = useInternalSheet(props, data);
fieldCopy.track(data, computed(() => unsaved.value || pending.value));
const { offlineSince, openedWithCopy, copy: fieldSheet, preparing: preparingField, prepareResult, prepare: prepareField, forget: forgetField } = fieldCopy;
const preparedAt = computed(() => (fieldSheet.value?.kept ? fieldSheet.value.savedAt : null));
const teamId = computed(() => data.value?.squad.teamId ?? '');

/** Acta en papel de este partido para apuntar en directo (cabecera rellena; jugadores y datos, a mano). */
function downloadPaper() {
  if (!data.value) return;
  const { squad, match } = data.value;
  void downloadPaperSheet({ teamName: squad.teamName, teamId: squad.teamId, teamCrestUrl: squad.teamCrestUrl, competition: squad.competitionName, season: squad.seasonLabel, match });
}

const { myPerformance, canSuggest, suggesting, sentNotice, pendingSuggestion, lastResolved, onSuggestionSent } = useSheetSuggestions(props, data, canEdit);

// Como en la plantilla y la convocatoria: por posición si se elige así, y dentro de cada grupo, en el orden de la tabla.
const groupByPosition = useGroupByPosition('match-sheet');
const { sortKey, sortDesc, sortSheet, sortedRows } = useSheetSort(rows);
const editGroups = computed(() => grouped(sortedRows.value.filter(inSheet), groupByPosition.value));
const playedGroups = computed(() => grouped(sortedRows.value.filter((r) => r.played), groupByPosition.value));
// Una línea de alguien que jugó y sin nota: sin resultado todavía (el acta se abre a la hora del partido), la nota espera
// a que llegue y sale sola; con él, se calcula al guardar.
const pendingRatingTitle = computed(() =>
  data.value?.match.homeGoals === null ? 'Sin nota hasta que haya resultado: sale sola cuando llegue' : 'La nota se calcula al guardar el acta');
/** Lo que reciben por igual la tabla y las fichas del acta. */
const gridProps = computed<SheetGridProps>(() => ({
  groups: canEdit.value ? editGroups.value : playedGroups.value,
  canEdit: canEdit.value,
  hasCallUp: hasCallUp.value,
  officialSheet: !!data.value?.officialSheet,
  officialChanged: officialChanged.value,
  pendingRatingTitle: pendingRatingTitle.value,
  sortKey: sortKey.value,
  sortDesc: sortDesc.value,
}));

// Notas de cada línea en un modal: en la tabla solo cabe un trozo y la casilla cortaba lo escrito.
const noteRow = ref<Row | null>(null);
const noteContext = computed(() => (data.value ? `Jornada ${data.value.match.matchday} · ${opponentLabel(data.value.match, teamId.value)}` : ''));
function applyNote(note: string | null) {
  if (noteRow.value) noteRow.value.notes = note;
  noteRow.value = null;
}
const openNote = (row: Row) => { noteRow.value = row; };

const requestMounted = useLazyMount(requestingRival);
const noteMounted = useLazyMount(() => noteRow.value !== null);
const suggestMounted = useLazyMount(suggesting);
</script>

<template>
  <LoadingState v-if="loading && !data" label="Cargando el partido" shape="page" />
  <Alert v-else-if="error" kind="error">{{ error }}</Alert>

  <template v-else-if="data">
    <MatchScoreCard :match="data.match" :team-id="teamId" @open-official="selectTab('partido')" />

    <RivalAccessCard
      v-if="rivalAccessState && rival?.access"
      :state="rivalAccessState"
      :rival="rival"
      :match-id="matchId"
      @request="requestRival(false)"
    />

    <RequestAccessModal
      v-if="rival?.access && requestMounted"
      :open="requestingRival"
      :squad-id="rival.squadId"
      :match-id="matchId"
      :team-name="rival.teamName"
      :access="rival.access"
      :prefer-video="requestPreferVideo"
      @close="requestingRival = false"
      @requested="onRivalRequested"
    />

    <!-- El próximo partido con la convocatoria sin enviar: el aviso, en cualquier pestaña menos la suya -->
    <Alert v-if="callUpDue && tab !== 'convocatoria'" kind="warning" class="mt-4">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p class="flex min-w-0 items-start gap-2">
          <Icon icon="triangle-exclamation" class="mt-1 h-3.5 w-3.5 shrink-0" />
          <span><strong>Es el próximo partido del equipo</strong> y la convocatoria todavía no está enviada: prepárala y envíala para que cada jugador la firme.</span>
        </p>
        <button type="button" class="btn-primary btn-sm py-1.5" @click="selectTab('convocatoria')"><Icon icon="users" class="mr-1.5 h-3 w-3" />Ir a la convocatoria</button>
      </div>
    </Alert>

    <!-- El otro equipo propone otra fecha y hora: el aviso, en cualquier pestaña menos la suya -->
    <Alert v-if="rescheduleAwaiting?.currentProposal?.kickoffAt && tab !== 'horario'" kind="warning" class="mt-4">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p class="flex min-w-0 items-start gap-2">
          <Icon icon="clock-rotate-left" class="mt-1 h-3.5 w-3.5 shrink-0" />
          <span><strong>{{ rescheduleAwaiting.requestedByTeamId === rescheduleView?.myTeamId ? rescheduleAwaiting.respondingTeamName : rescheduleAwaiting.requestedByTeamName }} quiere cambiar el horario:</strong> propone jugarlo el {{ formatKickoff(rescheduleAwaiting.currentProposal.kickoffAt) }}.</span>
        </p>
        <button type="button" class="btn-primary btn-sm py-1.5" @click="selectTab('horario')"><Icon icon="comment-dots" class="mr-1.5 h-3 w-3" />Contestar</button>
      </div>
    </Alert>

    <ResponsiveTabs
      :items="tabItems"
      :model-value="tab"
      label="Secciones del partido"
      class="mt-6"
      @update:model-value="(key) => selectTab(key as Tab)"
    />

    <div v-if="tab === 'partido'" class="mt-6">
      <OfficialSheetPanel :match-id="matchId" :match="data.match" :highlight-team-id="teamId" :squad-id="squadId" />
    </div>

    <!-- Montado solo con la pestaña abierta: su refresco en directo para al cambiar de pestaña -->
    <div v-else-if="tab === 'convocatoria'" class="mt-6">
      <MatchCallUpPanel :squad-id="squadId" :match-id="matchId" @sent="(value) => (callUpSent = value)" />
    </div>

    <div v-else-if="tab === 'comparador'" class="mt-6">
      <SheetComparison :squad-id="squadId" :match-id="matchId" />
    </div>

    <div v-else-if="tab === 'video'" class="mt-6">
      <MatchVideos
        :match-id="matchId"
        :upload-squad-id="squadId"
        :can-upload="isStaff"
        :requestable="rivalRequestable"
        :analyzable="isStaff && data.match.status === 'Played'"
        :match-title="`${data.match.homeTeam.name} vs ${data.match.awayTeam.name}`"
        :kickoff-at="data.match.kickoffAt"
        @request="requestRival(true)"
        @share="shareVideo"
        @analyze="goToVideoProposal"
      />
    </div>

    <div v-else-if="tab === 'pases'" class="mt-6">
      <MatchPassesPanel :squad-id="squadId" :match-id="matchId" :preset="passPreset" />
    </div>

    <div v-else-if="tab === 'arbitros'" class="mt-6">
      <MatchOfficialsPanel :match-id="matchId" />
    </div>

    <div v-else-if="tab === 'previa'" class="mt-6">
      <MatchPreview :match-id="matchId" :my-team-id="teamId" :squad-id="squadId" />
    </div>

    <!-- Montado solo con la pestaña abierta: su refresco en directo para al cambiar de pestaña -->
    <div v-else-if="tab === 'horario'" class="mt-6">
      <RescheduleChannel :match-id="matchId" @changed="(v) => (rescheduleView = v)" />
    </div>

    <section v-else class="mt-6">
      <!-- Del vídeo: la propuesta del analizador, para el club, el cuerpo técnico y el administrador (que solo mira) -->
      <VideoProposalPanel
        v-if="canPrepare && data.match.status === 'Played'"
        class="mb-6"
        :squad-id="squadId"
        :match-id="matchId"
        :sheet="data"
        :unsaved-sheet="unsaved"
        @applied="onVideoApplied"
        @go-video="selectTab('video')"
      />

      <!-- Datos del equipo: lo colectivo que no trae el acta pública -->
      <TeamMatchStatsCard
        v-if="matchStarted"
        class="mb-6"
        :squad-id="squadId"
        :match-id="matchId"
        :stats="data.teamStats"
        :can-edit="canEdit"
        :team-name="data.squad.teamName"
        :team-crest-url="data.squad.teamCrestUrl"
        :opponent-name="opponentOf(data.match, teamId).name"
        :opponent-crest-url="opponentOf(data.match, teamId).crestUrl"
        @saved="(stats) => { if (data) data.teamStats = stats; }"
      />

      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 class="font-semibold text-slate-900">Acta interna del partido</h2>
            <RatingInfo />
          </div>
          <p class="text-xs text-slate-500">
            <template v-if="canEdit && hasCallUp">
              Salen los {{ calledCount }} convocados del partido: marca quién jugó y rellena su línea. {{ playedRows.length }} de {{ sheetRows.length }} en el acta.
            </template>
            <template v-else-if="canEdit">Este partido no tiene convocatoria, así que sale toda la plantilla: marca quién jugó y rellena su línea. {{ playedRows.length }} de {{ rows.length }} en el acta.</template>
            <template v-else-if="opensAt">Se abre a la hora del partido.</template>
            <template v-else>{{ playedRows.length }} jugadores en el acta.</template>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <GroupByPositionToggle v-if="canEdit || playedRows.length > 0" v-model="groupByPosition" />
          <template v-if="canSuggest">
            <Badge v-if="pendingSuggestion" tone="amber">Sugerencia pendiente de revisión</Badge>
            <button v-else type="button" class="btn-secondary" @click="suggesting = true">
              <Icon icon="pen" class="mr-1.5 h-3.5 w-3.5" />{{ myPerformance ? 'Sugerir una corrección' : 'Sugerir mi línea' }}
            </button>
          </template>
          <SearchSelect
            v-if="canEdit && hasCallUp && addable.length > 0"
            class="w-56"
            :model-value="null"
            :options="addable"
            placeholder="Añadir jugador"
            aria-label="Añadir al acta a un jugador de la plantilla que no iba convocado"
            title="Por si a última hora jugó alguien de la plantilla que no iba en la convocatoria"
            @update:model-value="addPlayer"
          />
          <!-- Antes del partido (opensAt), el acta en papel y la copia para el campo ya se pueden preparar -->
          <template v-if="canEdit || opensAt">
            <button
              v-if="canEdit && data.officialSheet && hasOfficialLines"
              type="button"
              class="btn-secondary"
              :disabled="saving || officialPending === 0"
              :title="officialPending === 0 ? 'La tabla ya coincide con el acta oficial' : 'Pone la titularidad, los minutos, los goles y las tarjetas del acta oficial; no se guarda hasta que pulses «Guardar acta»'"
              @click="applyOfficial()"
            ><Icon icon="file-import" class="mr-1.5 h-3.5 w-3.5" />Completar con el acta oficial</button>
            <button type="button" class="btn-ghost" title="PDF para imprimir y apuntar el partido a mano" @click="downloadPaper"><Icon icon="file-pdf" class="mr-1.5 h-3.5 w-3.5" />Acta en papel</button>
            <button
              v-if="!offlineSince"
              v-busy="preparingField"
              type="button"
              class="btn-ghost"
              :disabled="preparingField"
              title="Guarda el acta y la app en este móvil para abrirla y seguir apuntando aunque en el campo no haya cobertura"
              @click="prepareField"
            ><Icon icon="mobile-screen-button" class="mr-1.5 h-3.5 w-3.5" />Preparar para el campo</button>
            <template v-if="canEdit">
              <button v-if="unsaved" v-busy="saving" type="button" class="btn-secondary" :disabled="saving" title="Vuelve a lo último que se guardó" @click="reset">Deshacer cambios</button>
              <button v-busy="saving" type="button" class="btn-primary" :disabled="saving || conflicts.length > 0" :title="conflicts.length > 0 ? 'Antes elige qué se queda en las líneas que otro ha guardado mientras tanto' : undefined" @click="save">{{ saving ? 'Guardando…' : 'Guardar acta' }}</button>
            </template>
          </template>
        </div>
      </div>

      <Alert v-if="saveError" kind="error" class="mb-3">
        {{ saveError }}
        <ul v-if="lineErrors.length > 0" class="mt-1 list-disc pl-5">
          <li v-for="(line, index) in lineErrors" :key="index">{{ line }}</li>
        </ul>
      </Alert>
      <Alert v-if="saved" kind="success" class="mb-3">Acta guardada.</Alert>
      <Alert v-if="opensAt" kind="info" class="mb-3">
        <span class="inline-flex flex-wrap items-center gap-x-1">
          <span><Icon icon="clock" class="mr-1.5" />El acta interna se abre sola a la hora del partido, el {{ formatKickoff(opensAt) }}.</span>
          <InfoTip label="Cómo se rellena durante el partido">
            Desde la hora del partido se va rellenando sin esperar al resultado, también sin cobertura: si en el campo no la
            hay, pulsa antes «Preparar para el campo» en este móvil y se abrirá sola a su hora. La nota de cada jugador sale
            cuando llega el resultado, y cuando la federación publica el acta oficial, la app avisa a los dos equipos y el
            «Comparador» dice si coincide con la vuestra.
          </InfoTip>
        </span>
      </Alert>
      <FieldCopyNotice
        v-if="canEdit || opensAt"
        :offline-since="offlineSince"
        :prepared-at="preparedAt"
        :result="prepareResult"
        @forget="forgetField"
      />
      <SheetSyncNotices
        v-if="canEdit"
        :recovered-at="recoveredAt"
        :pending="pending"
        :offline="offline"
        :saving="saving"
        :conflicts="conflicts"
        :saved-at="savedAt"
        @discard="reset"
        @retry="save"
        @keep-mine="keepMine"
        @take-saved="takeSaved"
      />
      <OfficialSheetNotices
        :can-edit="canEdit"
        :awaiting="matchStarted && !data.officialSheet"
        :official-fill="officialFill"
        :provisional="!!data.match.officialSheetProvisional"
        :official-unmatched="officialUnmatched"
        :played-not-in-official="playedNotInOfficial"
        :squad-id="squadId"
      />
      <Alert v-if="sentNotice" kind="success" class="mb-3">Sugerencia enviada: tu club o tu entrenador la verán con tu mensaje y decidirán si cambian el acta.</Alert>
      <Alert v-else-if="canSuggest && lastResolved && !pendingSuggestion" :kind="lastResolved.status === 'Approved' ? 'success' : 'info'" class="mb-3">
        Tu última sugerencia de este partido fue <strong>{{ suggestionStatusLabels[lastResolved.status].toLowerCase() }}</strong>
        <template v-if="lastResolved.resolvedBy"> por {{ lastResolved.resolvedBy }}</template><template v-if="lastResolved.resolutionNote">: “{{ lastResolved.resolutionNote }}”</template>.
        <Badge :tone="suggestionStatusTone[lastResolved.status]" class="ml-1">{{ suggestionStatusLabels[lastResolved.status] }}</Badge>
      </Alert>

      <Alert v-if="canEdit && withVideoActions > 0" kind="info" class="mb-3">
        <Icon icon="video" class="mr-1.5" />Las acciones que puso el vídeo ({{ withVideoActions === 1 ? '1 jugador' : `${withVideoActions} jugadores` }})
        aún no cuentan en la nota: el vídeo solo las ve mientras identifica a cada uno, y si contaran puntuaría cuánto se le ve.
        Revísalas y guarda el acta para que cuenten.
      </Alert>

      <p v-if="!canEdit && !opensAt && playedRows.length === 0" class="text-sm text-slate-500">El cuerpo técnico todavía no ha registrado el acta de este partido.</p>

      <FitBox v-else-if="!opensAt" :steps="fitSteps" class="group/sheet overflow-x-hidden data-[stacked]:overflow-x-auto rounded-xl border border-slate-200 bg-surface shadow-sm">
        <SheetTable v-bind="gridProps" :squad-id="squadId" @sort="sortSheet" @note="openNote" />
        <!-- Si ni apretada cabe la tabla: una ficha por jugador, con sus casillas en rejilla, que se recoloca a cualquier ancho. -->
        <SheetCards v-bind="gridProps" @sort="sortSheet" @note="openNote" />
      </FitBox>

      <p class="content-note mt-3">
        Tit = titular (T, con la franja verde) o suplente (S, la fila sombreada) · Min = minutos (0-120) · G goles · A asistencias de gol · T tiros · TP tiros a puerta · PasC pases
        completados · PasI pases intentados · Pér pérdidas de balón · Rec recuperaciones · Desp despejes · Ent entradas · Int intercepciones ·
        Par paradas · F faltas · TA amarillas (dos implican roja). Con «jugó» desmarcado la línea se elimina del acta al guardar.
      </p>
      <p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <strong>La nota no se pone a mano:</strong> se calcula al guardar con los datos de cada línea, la posición del jugador y el
        resultado. Parte de 6,0 y suma o resta por ataque (goles, tiros a puerta), creación (asistencias de gol, acierto en el
        pase con 10 o más intentados y pérdidas de balón), defensa (entradas, intercepciones, recuperaciones, despejes, portería a cero y
        goles encajados para defensas), portería (paradas), disciplina (tarjetas) y
        resultado (según los minutos jugados). Escala de 3,0 a 10,0. Como el acta se abre a la hora del partido, sin
        resultado todavía la nota espera: sale sola cuando llega. Con el acta oficial cerrada, la portería a cero y los goles
        encajados son los de mientras el jugador estaba en el campo; sin ella, la parte de los del partido que le toca por sus
        minutos. Las acciones que vuelca el vídeo (<Icon icon="video" class="text-2xs text-warning" />) no cuentan hasta
        que se guarda el acta: el vídeo solo las ve mientras identifica a cada jugador.
      </p>
    </section>
    <PlayerNoteModal
      v-if="noteMounted"
      :open="noteRow !== null"
      :player-name="noteRow?.player.fullName ?? ''"
      :photo-url="noteRow?.player.photoUrl"
      :context="noteContext"
      :note="noteRow?.notes ?? null"
      :readonly="!canEdit"
      @close="noteRow = null"
      @save="applyNote"
    />
    <SuggestPerformanceModal
      v-if="canSuggest && suggestMounted"
      :open="suggesting"
      :match="data.match"
      :current="myPerformance"
      :opponent-label="opponentLabel(data.match, teamId)"
      @close="suggesting = false"
      @sent="onSuggestionSent"
    />
  </template>
</template>
