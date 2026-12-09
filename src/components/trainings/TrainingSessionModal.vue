<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import InjuryFormModal from '@/components/squads/InjuryFormModal.vue';
import TrainingAttendanceSummary from '@/components/trainings/TrainingAttendanceSummary.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import Modal from '@/components/ui/Modal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { ExerciseDto, Position, TrainingCatalogDto, TrainingSessionDto, TrialPlayerDto } from '@/types/api';
import { formatDayHeading, formatDurationMinutes, formatTime, toDateKey } from '@/utils/format';
import AttendanceHeading from './training-session/AttendanceHeading.vue';
import MySessionAttendance from './training-session/MySessionAttendance.vue';
import RollCallRow from './training-session/RollCallRow.vue';
import RollCallToolbar from './training-session/RollCallToolbar.vue';
import SessionDetails from './training-session/SessionDetails.vue';
import SessionItems from './training-session/SessionItems.vue';
import TrialPlayerAdder from './training-session/TrialPlayerAdder.vue';
import { keyOf, statusOptionsOf, trialCandidatesOf } from './training-session/trainingSession';
import { useRollCall } from './training-session/useRollCall';
import { useSessionActions } from './training-session/useSessionActions';
import { useSessionDrafts } from './training-session/useSessionDrafts';
import { useSessionInjuries } from './training-session/useSessionInjuries';

/**
 * Una sesión de entrenamiento: sus datos, los ejercicios preparados y quién viene. El cuerpo técnico lo edita todo,
 * apunta a los que vienen a prueba sin ficha y, si les hace ficha, los pasa a la plantilla; el club lo consulta. El
 * jugador de la plantilla ve la sesión, contesta si va o no podrá ir (y por qué) y, de sus compañeros, solo el resumen:
 * cuántos han contestado, cuántos van, cuántos están lesionados y cuántos vienen a prueba, sin nombres. Las piezas están
 * en training-session/: las reglas puras (trainingSession.ts), los borradores, la lista, las lesiones y las acciones
 * (use*.ts) y cada parte de la ventana.
 */
const props = defineProps<{
  open: boolean;
  squadId: string;
  sessionId: string | null;
  library: ExerciseDto[];
  catalog: TrainingCatalogDto | null;
  /** Foto de cada ficha de la plantilla, por id de ficha. */
  photos: Record<string, string | null>;
  /** Posición de cada ficha de la plantilla, por id de ficha (para agrupar la lista). */
  positions?: Record<string, Position | null>;
  /** Jugadores a prueba de la plantilla (para apuntar a uno ya conocido). */
  trialPlayers: TrialPlayerDto[];
}>();
const emit = defineEmits<{ close: []; changed: []; trialsChanged: []; promoted: [] }>();

const session = ref<TrainingSessionDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const editingDetails = ref(false);

const drafts = useSessionDrafts(session, () => props.catalog);
const { details, items, attendance, lineOf, itemsDirty, savedWithItems, itemsTotal, itemsProblem, attendanceDirty, take, retake, setStatus, setReason, markAll } = drafts;

const canEdit = computed(() => session.value?.canEdit ?? false);
// La lista con nombres es del cuerpo técnico y del club; al jugador solo le llega su línea.
const supervises = computed(() => canEdit.value || (session.value?.canSupervise ?? false));
const finished = computed(() => session.value?.finished ?? false);
// Lo que ya pasó es historia: datos y ejercicios se quedan como fueron; solo se sigue pasando lista.
const canChange = computed(() => canEdit.value && !finished.value);
const statusOptions = computed(() => statusOptionsOf(session.value));
const trialCandidates = computed(() => trialCandidatesOf(props.trialPlayers, session.value));

const { groupedRollCall, rollCallGroups } = useRollCall({ session, attendance, positions: () => props.positions });

// Las lesiones de esta sesión: solo con ella ya empezada.
const sessionDay = computed(() => (session.value ? toDateKey(new Date(session.value.startsAt)) : ''));
const canRecordInjuries = computed(() => canEdit.value && (session.value?.started ?? false));
const { injuryFormOpen, injuryForm, injuryLoading, openInjuryNew, openInjuryEdit } = useSessionInjuries({
  squadId: () => props.squadId,
  session,
  photos: () => props.photos,
  error,
});

// Se vuelve a pedir la sesión sin perder lo que se estaba cambiando (la asistencia, los ejercicios, los datos).
async function onInjurySaved() {
  injuryFormOpen.value = false;
  emit('changed');
  if (!props.sessionId) return;
  try {
    retake(await api.trainings.get(props.squadId, props.sessionId), editingDetails.value);
  } catch (e) {
    error.value = errorMessage(e);
  }
}

const {
  busy, absenceReason, absenceOpen, trialKnown, trialName, promoteFor, promoteForm,
  saveDetails, saveItems, saveAttendance, reportAbsence, addTrial, removeTrial, openPromote, promote, remove,
} = useSessionActions({
  squadId: () => props.squadId,
  session,
  drafts,
  editingDetails,
  finished,
  error,
  reload: load,
  notify: {
    changed: () => emit('changed'),
    trialsChanged: () => emit('trialsChanged'),
    promoted: () => emit('promoted'),
    close: () => emit('close'),
  },
});

async function load() {
  if (!props.sessionId) return;
  loading.value = true;
  error.value = null;
  editingDetails.value = false;
  absenceOpen.value = false;
  promoteFor.value = null;
  try {
    take(await api.trainings.get(props.squadId, props.sessionId));
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

watch(() => [props.open, props.sessionId], ([open]) => {
  if (open) void load();
  else session.value = null;
}, { immediate: true });

// Cancelar los datos vuelve a empezar todos los borradores desde lo guardado.
function cancelDetails(s: TrainingSessionDto) {
  editingDetails.value = false;
  take(s);
}
</script>

<template>
  <Modal :open="open" :title="session?.title ?? 'Entrenamiento'" size="xl" @close="emit('close')">
    <template #header>
      <div v-if="session" class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-bold text-slate-900">{{ session.title }}</h2>
          <Badge tone="blue">{{ session.kindLabel }}</Badge>
          <Badge v-if="session.finished" tone="slate">Ya realizado</Badge>
          <Badge v-else-if="session.started" tone="green">En curso</Badge>
          <Badge v-if="session.seriesId" tone="slate" title="Creado con repetición semanal">Serie semanal</Badge>
        </div>
        <p class="text-sm text-slate-500">
          {{ formatDayHeading(session.startsAt) }} · {{ formatTime(session.startsAt) }}–{{ formatTime(session.endsAt) }} ({{ formatDurationMinutes(session.durationMinutes) }})
          <template v-if="session.location"> · {{ session.location }}</template>
        </p>
      </div>
      <h2 v-else class="text-lg font-bold text-slate-900">Entrenamiento</h2>
    </template>

    <LoadingState v-if="loading && !session" label="Cargando el entrenamiento" shape="list" :count="4" />
    <Alert v-else-if="error && !session" kind="error">{{ error }}</Alert>

    <template v-else-if="session">
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>

      <!-- Datos de la sesión -->
      <SessionDetails
        v-model:kind="details.kind"
        v-model:title="details.title"
        v-model:date="details.date"
        v-model:time="details.time"
        v-model:duration-minutes="details.durationMinutes"
        v-model:location="details.location"
        v-model:notes="details.notes"
        :session="session"
        :catalog="catalog"
        :can-edit="canEdit"
        :can-change="canChange"
        :finished="finished"
        :editing="editingDetails"
        :saved-with-items="savedWithItems"
        :saving="busy === 'details'"
        :busy="busy !== null"
        @edit="editingDetails = true"
        @cancel="cancelDetails(session)"
        @save="saveDetails"
      />

      <!-- Ejercicios -->
      <SessionItems
        v-model:items="items"
        :session="session"
        :library="library"
        :catalog="catalog"
        :can-change="canChange"
        :items-dirty="itemsDirty"
        :items-total="itemsTotal"
        :items-problem="itemsProblem"
        :saving="busy === 'items'"
        :busy="busy !== null"
        @save="saveItems"
      />

      <!-- Asistencia -->
      <section>
        <AttendanceHeading :session="session" :supervises="supervises" />

        <MySessionAttendance
          v-if="session.mine && !canEdit"
          v-model:absence-open="absenceOpen"
          v-model:absence-reason="absenceReason"
          :session="session"
          :mine="session.mine"
          :answering="busy === 'absence'"
          :busy="busy !== null"
          @report="reportAbsence"
        />

        <TrainingAttendanceSummary :counts="session.counts" :finished="finished" :class="supervises ? 'mb-3' : ''" />

        <template v-if="supervises">
          <RollCallToolbar
            v-model:grouped="groupedRollCall"
            :can-edit="canEdit"
            :started="session.started"
            :finished="finished"
            :can-record-injuries="canRecordInjuries"
            :attendance-dirty="attendanceDirty"
            :busy="busy !== null"
            :saving="busy === 'attendance'"
            :injury-loading="injuryLoading"
            @mark-all="markAll"
            @record-injury="openInjuryNew"
            @save="saveAttendance"
          />

          <ul class="divide-y divide-line rounded-lg border border-line">
            <template v-for="group in rollCallGroups" :key="group.key">
              <li v-if="group.label" class="bg-surface-2 px-3 py-1.5 font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">{{ group.label }} · {{ group.rows.length }}</li>
              <RollCallRow
                v-for="line in group.rows"
                :key="keyOf(line)"
                v-model:promote-position="promoteForm.position"
                :line="line"
                :saved="lineOf(keyOf(line))"
                :session-day="sessionDay"
                :photo-url="line.squadPlayerId ? photos[line.squadPlayerId] ?? null : null"
                :can-edit="canEdit"
                :can-record-injuries="canRecordInjuries"
                :status-options="statusOptions"
                :busy="busy !== null"
                :injury-loading="injuryLoading"
                :promoting="promoteFor === line.trialPlayerId"
                :promote-busy="busy === 'promote'"
                @status="setStatus(keyOf(line), $event)"
                @reason="setReason(keyOf(line), $event)"
                @open-promote="openPromote(lineOf(keyOf(line))!)"
                @cancel-promote="promoteFor = null"
                @promote="promote(lineOf(keyOf(line))!)"
                @remove-trial="removeTrial(lineOf(keyOf(line))!)"
                @edit-injury="openInjuryEdit"
              />
            </template>
          </ul>

          <!-- Apuntar a alguien que viene a prueba -->
          <TrialPlayerAdder v-if="canEdit" v-model:name="trialName" v-model:known="trialKnown" :candidates="trialCandidates" :busy="busy !== null" @add="addTrial" />
        </template>
      </section>

      <InjuryFormModal
        :open="injuryFormOpen"
        :squad-id="squadId"
        :mode="injuryForm.mode"
        :target="injuryForm.target"
        :preset="injuryForm.preset"
        :players="injuryForm.players"
        :injured-player-ids="injuryForm.injured"
        @close="injuryFormOpen = false"
        @saved="onInjurySaved"
      />
    </template>

    <template v-if="session && canEdit" #footer>
      <div class="flex flex-wrap justify-between gap-2">
        <div class="flex gap-2">
          <button v-if="canChange" type="button" class="btn-ghost-danger" :disabled="busy !== null" @click="remove"><Icon icon="trash" class="mr-1.5 h-3.5 w-3.5" />Borrar sesión</button>
        </div>
        <button type="button" class="btn-secondary" @click="emit('close')">Cerrar</button>
      </div>
    </template>
  </Modal>
</template>
