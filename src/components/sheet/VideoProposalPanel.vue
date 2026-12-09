<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import VideoMomentsModal from '@/components/sheet/VideoMomentsModal.vue';
import {
  momentKindLabels,
  playerMoments,
  teamMoments,
  type MomentKind,
  type MomentSide,
  type MomentVideo,
  type VideoMoment,
} from '@/components/sheet/videoMoments';
import { sheetOpenLabel } from '@/components/sheet/sheetOpen';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import { confirmDialog } from '@/composables/useConfirm';
import type { MatchSheetDto, TeamMatchStatsDto, VideoAnalysisPartDto, VideoAnalysisPlayerDto, VideoTeamField } from '@/types/api';
import { formatKickoff, positionShortLabels, videoPartLabels } from '@/utils/format';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import AnalysisPartState from './proposal/AnalysisPartState.vue';
import AnalysisQuality from './proposal/AnalysisQuality.vue';
import ProposedTeamStats from './proposal/ProposedTeamStats.vue';
import TeamPicker from './proposal/TeamPicker.vue';
import TrackedPlayers from './proposal/TrackedPlayers.vue';
import { useAnalysisControls } from './proposal/useAnalysisControls';
import { useVideoAnalysis } from './proposal/useVideoAnalysis';
import {
  isTicked,
  PAGE,
  playersOf,
  playerTitle,
  proposedAssignments,
  stateLabels,
  stateTones,
  teamFixed,
  teamRowsOf,
  type AppliedSummary,
  type TickedFields,
} from './proposal/videoProposal';

/**
 * «Del vídeo»: la propuesta de acta interna que deja el analizador al pasar por el vídeo del partido. Enseña el estado
 * del análisis y cuánto se puede fiar uno de él, los datos de equipo propuestos frente a los del acta (se aceptan uno a
 * uno) y los jugadores. Con el acta oficial, el analizador lee el dorsal de cada jugador en el vídeo: dice cuál de los dos
 * equipos es el nuestro y cada jugador llega ya con su ficha (el técnico solo corrige si hace falta). Sin acta, cada línea
 * es un tramo seguido que el técnico asigna a mano. Con el acta oficial cerrada, al volcar los minutos (por descarte: sin
 * cambio, el partido entero), la titularidad, los goles y las tarjetas salen de ella, también para los que no salen en el
 * vídeo. Nada se escribe hasta «Volcar al acta». Desde Ojeador 2.1.2 cada acción (de un jugador o del equipo) se puede
 * ver en el vídeo, en el segundo en que pasó.
 */
const props = defineProps<{
  squadId: string;
  matchId: string;
  sheet: MatchSheetDto;
  /** Hay cambios sin guardar en la tabla del acta: al volcar se recarga y se perderían. */
  unsavedSheet?: boolean;
}>();
const emit = defineEmits<{ applied: [sheet: MatchSheetDto]; 'go-video': [] }>();

const { analysis, loading, loadError, open, ourTeam, assigned, shown, adopt, parts, readyParts, chosenParts, noAnalyzer, schedule, load } =
  useVideoAnalysis(props);

const canManage = computed(() => (analysis.value?.canManage ?? false) && props.sheet.canEdit);
const rivalName = computed(() =>
  props.sheet.match.homeTeam.id === props.sheet.squad.teamId ? props.sheet.match.awayTeam.name : props.sheet.match.homeTeam.name,
);

const applying = ref(false);
const applyError = ref<string | null>(null);
const applied = ref<AppliedSummary | null>(null);
/** Con el acta oficial cerrada: minutos, titulares, goles y tarjetas de ella, también de los que no salen en el vídeo. */
const fillFromOfficialSheet = ref(true);
const officialSheetClosed = computed(() => analysis.value?.officialSheetClosed ?? false);
/** Publicada pero sin cerrar por el árbitro: hasta que la cierre no se puede completar con ella. */
const officialSheetOpen = computed(() => !officialSheetClosed.value && (analysis.value?.officialSheetProvisional ?? false));

const { requesting, requestError, request, cancelling, cancel, pausing, togglePause } = useAnalysisControls(props, { adopt, schedule, load }, applied);

// --- Datos de equipo: lo que propone el vídeo (sumadas sus partes) frente a lo que hay en el acta ---

const stats = computed<TeamMatchStatsDto | null>(() => props.sheet.teamStats ?? null);
const teamRows = computed(() => teamRowsOf(chosenParts.value, ourTeam, stats.value));
/** Lo que el técnico marca o desmarca a mano; el resto, como propone `isTicked`. */
const ticked = reactive<TickedFields>({});
const acceptedFields = computed(() => teamRows.value.filter((row) => isTicked(row, ticked)).map((row) => row.field));

// --- Jugadores seguidos ---

const playerOptions = computed<SelectOption[]>(() =>
  props.sheet.entries.map(({ player }) => ({
    value: player.id,
    label: player.fullName,
    hint: player.position ? positionShortLabels[player.position] : undefined,
    photo: player.photoUrl,
  })),
);

// --- Ver en el vídeo: cada acción en el segundo en que pasó ---

interface MomentsView {
  title: string;
  subtitle: string;
  moments: VideoMoment[];
  kind: MomentKind | null;
  sides: Record<MomentSide, string> | null;
}
// Lo último que se abrió se queda mientras la ventana se cierra (si no, se vaciaría durante el fundido).
const momentsView = ref<MomentsView | null>(null);
const momentsOpen = ref(false);
const momentVideos = computed<MomentVideo[]>(() =>
  parts.value.map((p) => ({ videoId: p.videoId, contentType: p.contentType, label: videoPartLabels[p.part], title: p.title })));
const sideNames = computed<Record<MomentSide, string>>(() => ({ ours: props.sheet.squad.teamName, rival: rivalName.value }));

function watchPlayer(part: VideoAnalysisPartDto, player: VideoAnalysisPlayerDto, kind: MomentKind) {
  momentsView.value = {
    title: playerTitle(part, player),
    subtitle: `${momentKindLabels[kind]} en el vídeo · ${videoPartLabels[part.part]} · ${part.title}`,
    moments: playerMoments(part, player),
    kind,
    sides: null,
  };
  momentsOpen.value = true;
}

/** Las de los dos equipos, sumadas las partes elegidas (como la tabla). */
const teamMomentList = computed<VideoMoment[]>(() =>
  chosenParts.value.flatMap((part) => teamMoments(part, ourTeam[part.videoId] as number, sideNames.value)));

function watchTeam(kind: MomentKind | null) {
  momentsView.value = {
    title: kind ? `${momentKindLabels[kind]} en el vídeo` : 'Las jugadas del partido en el vídeo',
    subtitle: `${sideNames.value.ours} y ${sideNames.value.rival} · ${chosenParts.value.map((p) => videoPartLabels[p.part]).join(' y ')}`,
    moments: teamMomentList.value,
    kind,
    sides: sideNames.value,
  };
  momentsOpen.value = true;
}

function assign(videoId: string, tracklet: number, value: string | number | null) {
  (assigned[videoId] ??= {})[tracklet] = typeof value === 'string' ? value : null;
  applied.value = null;
}

function chooseTeam(part: VideoAnalysisPartDto, team: number) {
  if (teamFixed(part) || ourTeam[part.videoId] === team) return;
  ourTeam[part.videoId] = team;
  // Los jugadores asignados eran del otro equipo.
  assigned[part.videoId] = proposedAssignments(part, team);
  shown[part.videoId] = part.identified ? part.players.length : PAGE;
  applied.value = null;
}

const assignments = computed(() =>
  chosenParts.value.map((part) => ({
    videoId: part.videoId,
    ourTeam: ourTeam[part.videoId] as number,
    players: playersOf(part, ourTeam[part.videoId])
      .map((p) => ({ tracklet: p.tracklet, squadPlayerId: assigned[part.videoId]?.[p.tracklet] ?? null }))
      .filter((a): a is { tracklet: number; squadPlayerId: string } => !!a.squadPlayerId),
  })),
);
const assignedCount = computed(() => assignments.value.reduce((total, part) => total + part.players.length, 0));
const nothingToApply = computed(() => acceptedFields.value.length === 0 && assignedCount.value === 0);

// --- Volcar al acta ---

async function apply(overwrite = false) {
  if (!overwrite && props.unsavedSheet && !(await confirmDialog({
    title: 'Tienes cambios sin guardar en el acta',
    message: 'Al volcar la propuesta se recarga el acta y lo que hayas escrito en la tabla sin guardar se pierde. Guarda antes el acta si quieres conservarlo.',
    confirmLabel: 'Volcar y descartarlos',
    cancelLabel: 'Cancelar',
    danger: true,
  }))) return;

  applying.value = true;
  applyError.value = null;
  applied.value = null;
  try {
    const result = await api.squads.applyVideoAnalysis(props.squadId, props.matchId, {
      videos: assignments.value,
      teamFields: acceptedFields.value,
      overwrite,
      fillFromOfficialSheet: fillFromOfficialSheet.value,
    });
    for (const field of Object.keys(ticked) as VideoTeamField[]) delete ticked[field];
    adopt(result.analysis);
    applied.value = {
      team: result.teamValuesWritten,
      lines: result.linesWritten,
      untouched: result.playersWithoutChanges,
      fromSheet: result.linesFromOfficialSheet ?? 0,
    };
    emit('applied', result.sheet);
  } catch (e) {
    // El acta ya tiene otros valores en algo de lo que se vuelca: se enseña qué cambia y se pide confirmarlo dos veces.
    if (e instanceof ApiError && e.code === 'video_analysis.overwrite' && !overwrite) {
      const first = await confirmDialog({
        title: 'El acta ya tiene datos apuntados',
        message: `${e.message} El resto de la propuesta solo rellena lo que estaba vacío.`,
        confirmLabel: 'Continuar',
        cancelLabel: 'Revisarlo',
      });
      const second = first && await confirmDialog({
        title: '¿Seguro? Se sustituye lo apuntado',
        message: 'Los valores del acta de esa lista se cambian por los del vídeo y no se pueden recuperar. Lo demás del acta no se toca.',
        confirmLabel: 'Sí, sobrescribir',
        cancelLabel: 'No, volver',
        danger: true,
      });
      if (second) {
        await apply(true);
        return;
      }
    } else {
      applyError.value = errorMessage(e);
    }
  } finally {
    applying.value = false;
  }
}
</script>

<template>
  <section id="video-proposal" class="card scroll-mt-20" aria-labelledby="video-proposal-title">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="video-proposal-title" class="font-semibold text-slate-900"><Icon icon="video" class="mr-1.5 h-3.5 w-3.5 text-accent-400" />Del vídeo</h2>
        <p class="text-xs text-slate-500">
          Lo que el analizador saca del vídeo del partido, como propuesta: revísala, di qué jugador es cada uno y vuelca al acta solo lo que aceptes.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <template v-if="!open">
          <Badge v-for="part in parts" :key="part.videoId" :tone="stateTones[part.state]">
            <template v-if="parts.length > 1">{{ videoPartLabels[part.part] }} · </template>{{ part.state === 'Ready' && part.appliedAt ? 'Volcado al acta' : stateLabels[part.state] }}<template v-if="part.state === 'Running' || part.pausedMidway"> · {{ part.progress }} %</template>
          </Badge>
        </template>
        <button v-if="analysis && parts.length > 0" type="button" class="btn-ghost btn-sm" :aria-expanded="open" aria-controls="video-proposal-body" @click="open = !open">
          <Icon icon="chevron-down" class="h-3 w-3 transition-transform" :class="open ? 'rotate-180' : ''" />{{ open ? 'Ocultar' : 'Ver la propuesta' }}
        </button>
      </div>
    </div>

    <LoadingState v-if="loading" label="Cargando la propuesta del vídeo" shape="lines" class="mt-4" />
    <Alert v-else-if="loadError" kind="error" class="mt-4">{{ loadError }}</Alert>

    <div v-else-if="analysis" v-show="open || parts.length === 0" id="video-proposal-body">
      <div v-if="parts.length === 0" class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <p>
          Este partido todavía no tiene vídeo de tu plantilla.
          <template v-if="analysis.enabled">Al subirlo se comprime y, cuando termina, se analiza solo.</template>
        </p>
        <button v-if="canManage" type="button" class="btn-secondary btn-sm" @click="emit('go-video')">
          <Icon icon="cloud-arrow-up" class="h-3 w-3" />Subir el vídeo
        </button>
      </div>

      <Alert v-if="requestError" kind="error" class="mt-4">{{ requestError }}</Alert>
      <Alert v-if="noAnalyzer" kind="warning" class="mt-4">
        <strong>No hay ningún analizador encendido</strong>: lo que está en cola espera y empieza solo en cuanto se conecte uno;
        no hace falta volver a pedirlo.
        <template v-if="analysis.analyzerSeenAt"> Última señal: {{ formatKickoff(analysis.analyzerSeenAt) }}.</template>
      </Alert>

      <div v-for="part in parts" :key="part.videoId" class="mt-4 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
        <AnalysisPartState
          :part="part"
          :enabled="analysis.enabled"
          :can-manage="canManage"
          :pausing="pausing"
          :cancelling="cancelling"
          :requesting="requesting"
          :applying="applying"
          @toggle-pause="togglePause(part)"
          @cancel="cancel(part)"
          @request="request(part)"
        />

        <!-- Propuesta lista -->
        <template v-if="part.state === 'Ready' && part.quality">
          <AnalysisQuality :part="part" :quality="part.quality" :can-manage="canManage" :enabled="analysis.enabled" />

          <!-- Cuál de los dos equipos es el nuestro -->
          <TeamPicker
            :part="part"
            :our-team="ourTeam[part.videoId]"
            :team-name="sheet.squad.teamName"
            :rival-name="rivalName"
            @choose="(team) => chooseTeam(part, team)"
          />

          <!-- Jugadores seguidos del equipo elegido -->
          <TrackedPlayers
            v-if="ourTeam[part.videoId] !== null && ourTeam[part.videoId] !== undefined"
            v-model:shown="shown[part.videoId]"
            :part="part"
            :our-team="ourTeam[part.videoId]"
            :team-name="sheet.squad.teamName"
            :can-manage="canManage"
            :assigned="assigned[part.videoId]"
            :player-options="playerOptions"
            @assign="(tracklet, value) => assign(part.videoId, tracklet, value)"
            @watch="(player, kind) => watchPlayer(part, player, kind)"
          />

          <!-- Con qué modelos se analizó: solo llega para el administrador -->
          <div v-if="part.weights" class="mt-3 rounded-lg border border-dashed border-line px-3 py-2 text-2xs text-slate-500">
            <p class="font-semibold text-slate-600">
              Modelos de {{ part.analyzerName }} {{ part.analyzerVersion }}
              <span class="font-normal text-slate-400">· solo lo ves tú, como administrador</span>
            </p>
            <ul class="mt-1 space-y-0.5">
              <li v-for="model in part.weights.split(' · ')" :key="model" class="break-words">{{ model }}</li>
            </ul>
          </div>
        </template>
      </div>

      <!-- Datos de equipo: vídeo frente a acta -->
      <ProposedTeamStats
        v-if="teamRows.length > 0"
        :rows="teamRows"
        :can-manage="canManage"
        :parts-count="chosenParts.length"
        :team-name="sheet.squad.teamName"
        :ticked="ticked"
        :moments="teamMomentList"
        @tick="(field, checked) => (ticked[field] = checked)"
        @watch="watchTeam"
      />

      <!-- Volcar -->
      <div v-if="readyParts.length > 0" class="mt-5 border-t border-slate-100 pt-4">
        <Alert v-if="applyError" kind="error" class="mb-3">{{ applyError }}</Alert>
        <Alert v-if="applied" kind="success" class="mb-3">
          <template v-if="applied.team === 0 && applied.lines === 0">El acta ya tenía todo lo que has marcado: no ha cambiado nada.</template>
          <template v-else>
            Volcado al acta: {{ applied.team }} {{ applied.team === 1 ? 'dato' : 'datos' }} de equipo y {{ applied.lines }} {{ applied.lines === 1 ? 'línea' : 'líneas' }} de jugador.
          </template>
          <template v-if="applied.fromSheet > 0"> {{ applied.fromSheet }} {{ applied.fromSheet === 1 ? 'sale' : 'salen' }} solo del acta oficial: {{ applied.fromSheet === 1 ? 'jugó' : 'jugaron' }} sin que el vídeo {{ applied.fromSheet === 1 ? 'lo identificara' : 'los identificara' }}.</template>
          <template v-if="applied.untouched > 0"> {{ applied.untouched }} {{ applied.untouched === 1 ? 'jugador asignado no tenía' : 'jugadores asignados no tenían' }} nada que cambiar.</template>
          <template v-if="applied.lines > 0 && !(officialSheetClosed && fillFromOfficialSheet)"> Revisa abajo los minutos de las líneas nuevas.</template>
        </Alert>

        <label v-if="canManage && officialSheetClosed" class="mb-3 flex items-start gap-2 text-sm text-slate-700">
          <input v-model="fillFromOfficialSheet" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-slate-300 text-accent-400" />
          <span>
            Completar con el acta oficial
            <span class="block text-xs text-slate-500">
              El acta oficial está cerrada: los minutos (sin cambio, el partido entero, aunque el vídeo no lo vea todo el rato), quién fue titular, los goles y
              las tarjetas salen de ella, también para los que jugaron y el vídeo no identificó.
            </span>
          </span>
        </label>
        <p v-else-if="canManage && officialSheetOpen" class="mb-3 flex items-start gap-2 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-sm text-warning-strong" role="status">
          <Icon icon="hourglass-half" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong>{{ sheetOpenLabel }}.</strong> Hasta que la cierre no se puede completar con ella: lo que vuelques sale del vídeo. La app vuelve a
            mirarla sola y, en cuanto se cierre, aquí podrás completar los minutos, los goles y las tarjetas con el acta oficial.
          </span>
        </p>

        <div v-if="canManage" class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-slate-500">
            <template v-if="chosenParts.length === 0">Elige primero cuál de los dos equipos es el tuyo.</template>
            <template v-else>
              Vas a volcar {{ acceptedFields.length }} {{ acceptedFields.length === 1 ? 'dato' : 'datos' }} de equipo y {{ assignedCount }}
              {{ assignedCount === 1 ? 'jugador asignado' : 'jugadores asignados' }}.
            </template>
          </p>
          <button type="button" class="btn-primary" v-busy="applying" :disabled="applying || nothingToApply || chosenParts.length === 0" @click="apply()">
            Volcar al acta
          </button>
        </div>
        <p v-else-if="!analysis.canManage" class="text-xs text-slate-500">Solo el cuerpo técnico puede volcar la propuesta al acta; el club la consulta.</p>

        <p class="content-note mt-3">
          El vídeo propone, tú decides: un dato que el vídeo no ha visto nunca borra lo apuntado, y si lo que vuelcas cambia algo que ya estaba en el
          acta se te pide confirmarlo dos veces.
          <template v-if="officialSheetClosed && fillFromOfficialSheet">Los minutos, los titulares, los goles y las tarjetas son los del acta oficial.</template>
          <template v-else>
            A quien no tenía línea se le crea con los minutos que se le ha visto en el vídeo (corrígelos en el acta) y los goles solo se apuntan a quien
            no tuviera ninguno: mandan los del acta oficial.
          </template>
        </p>
      </div>
    </div>

    <VideoMomentsModal
      :open="momentsOpen"
      :title="momentsView?.title ?? ''"
      :subtitle="momentsView?.subtitle"
      :moments="momentsView?.moments ?? []"
      :videos="momentVideos"
      :kind="momentsView?.kind ?? null"
      :sides="momentsView?.sides ?? null"
      @close="momentsOpen = false"
    />
  </section>
</template>
