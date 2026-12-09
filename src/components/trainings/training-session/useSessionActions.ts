import { ref, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import { useAlertsStore } from '@/stores/alerts';
import type { Position, TrainingAttendanceDto, TrainingSessionDto } from '@/types/api';
import { detailsRequest } from './trainingSession';
import type { SessionDrafts } from './useSessionDrafts';

export type SessionBusy = 'details' | 'items' | 'attendance' | 'absence' | 'delete' | 'trial' | 'promote' | null;

/**
 * Lo que se guarda de una sesión, una cosa a la vez: los datos, los ejercicios, la asistencia, la respuesta del jugador
 * (voy o no podré ir, con su motivo), los jugadores a prueba (apuntarlos, quitarlos y hacerles ficha) y borrarla. Cada
 * acción que sale bien pone la sesión que devuelve la API y avisa de que ha cambiado.
 */
export function useSessionActions(opts: {
  squadId: () => string;
  session: Ref<TrainingSessionDto | null>;
  drafts: Pick<SessionDrafts, 'details' | 'items' | 'attendance' | 'take' | 'itemsProblem' | 'savedWithItems' | 'injured'>;
  editingDetails: Ref<boolean>;
  finished: Readonly<Ref<boolean>>;
  error: Ref<string | null>;
  /** Vuelve a pedir la sesión entera (tras hacer ficha a uno a prueba). */
  reload: () => Promise<void>;
  notify: { changed: () => void; trialsChanged: () => void; promoted: () => void; close: () => void };
}) {
  const { squadId, session, drafts, editingDetails, finished, error, reload, notify } = opts;
  const { details, items, attendance, take, itemsProblem, savedWithItems, injured } = drafts;
  const alerts = useAlertsStore();
  const busy = ref<SessionBusy>(null);

  // El jugador que no podrá ir, con su motivo.
  const absenceReason = ref('');
  const absenceOpen = ref(false);
  // Jugadores a prueba: apuntar a uno conocido o a uno nuevo por su nombre, y hacerle ficha.
  const trialKnown = ref<string | null>(null);
  const trialName = ref('');
  const promoteFor = ref<string | null>(null);
  const promoteForm = ref<{ position: Position | null; shirtNumber: number | null }>({ position: null, shirtNumber: null });

  async function run<T>(what: SessionBusy, action: () => Promise<T>, after?: (result: T) => void) {
    busy.value = what;
    error.value = null;
    try {
      after?.(await action());
      notify.changed();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  function saveDetails() {
    if (!session.value) return;
    const body = detailsRequest(details.value, session.value, items.value, savedWithItems.value);
    void run('details', () => api.trainings.update(squadId(), session.value!.id, body), (s) => { take(s); editingDetails.value = false; });
  }

  function saveItems() {
    if (!session.value || itemsProblem.value) return;
    void run('items', () => api.trainings.setItems(squadId(), session.value!.id, items.value), take);
  }

  function saveAttendance() {
    if (!session.value) return;
    void run('attendance', () => api.trainings.setAttendance(squadId(), session.value!.id, attendance.value.filter((a) => !injured(a))), take);
  }

  function reportAbsence(willMiss: boolean) {
    if (!session.value) return;
    void run('absence', () => api.trainings.reportAbsence(session.value!.id, willMiss, willMiss ? absenceReason.value.trim() || null : null), (s) => {
      take(s);
      absenceOpen.value = false;
      absenceReason.value = '';
      void alerts.load();
    });
  }

  function addTrial(known: boolean) {
    if (!session.value) return;
    const body = known
      ? { trialPlayerId: trialKnown.value, fullName: null, notes: null }
      : { trialPlayerId: null, fullName: trialName.value.trim(), notes: null };
    if (known ? !body.trialPlayerId : !body.fullName) return;
    void run('trial', () => api.trainings.addTrialToTraining(squadId(), session.value!.id, body), (s) => {
      take(s);
      trialKnown.value = null;
      trialName.value = '';
      notify.trialsChanged();
    });
  }

  async function removeTrial(line: TrainingAttendanceDto) {
    if (!session.value || !line.trialPlayerId) return;
    const ok = await confirmDialog({ title: `Quitar a ${line.playerName} de esta sesión`, message: 'Solo deja de contar en este entrenamiento; sigue apuntado como jugador a prueba.', confirmLabel: 'Quitar' });
    if (!ok) return;
    void run('trial', () => api.trainings.removeTrialFromTraining(squadId(), session.value!.id, line.trialPlayerId!), take);
  }

  function openPromote(line: TrainingAttendanceDto) {
    promoteFor.value = line.trialPlayerId;
    promoteForm.value = { position: null, shirtNumber: null };
  }

  function promote(line: TrainingAttendanceDto) {
    if (!session.value || !line.trialPlayerId) return;
    void run('promote', () => api.trainings.promoteTrialPlayer(squadId(), line.trialPlayerId!, { position: promoteForm.value.position, shirtNumber: promoteForm.value.shirtNumber || null }), () => {
      promoteFor.value = null;
      notify.promoted();
      void reload();
    });
  }

  // Solo esta sesión (no hay borrado en bloque) y solo si no ha acabado.
  async function remove() {
    if (!session.value || finished.value) return;
    const ok = await confirmDialog({
      title: 'Borrar la sesión',
      message: 'Se borra solo esta sesión, con sus ejercicios y su asistencia. Si aún no ha empezado, a los jugadores con cuenta se les avisa de que se anula.',
      confirmLabel: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    void run('delete', () => api.trainings.remove(squadId(), session.value!.id), () => notify.close());
  }

  return {
    busy, absenceReason, absenceOpen, trialKnown, trialName, promoteFor, promoteForm,
    saveDetails, saveItems, saveAttendance, reportAbsence, addTrial, removeTrial, openPromote, promote, remove,
  };
}
