import { reactive, ref, type Ref, type ShallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import type { SquadChangeSource } from '@/composables/useSquadSync';
import { useAuthStore } from '@/stores/auth';
import type { Position, SquadDetailDto, SquadPlayerDto, SquadVisibility } from '@/types/api';
import { positionLabels } from '@/utils/format';
import { toRequest, type PlayerForm } from './squadPlayers';

interface SquadPlayerActionsOptions {
  squadId: Ref<string>;
  detail: ShallowRef<SquadDetailDto | null>;
  /** Mientras se guarda algo (también pausa la comprobación de cambios de otros técnicos). */
  busy: Ref<boolean>;
  /** Tras un cambio propio: vuelve a pedir la plantilla y avisa a cada parte (useSquadSync). */
  changed: (source?: SquadChangeSource) => Promise<void>;
  /** Lo guardado ya devuelve la plantilla nueva: solo avisa a cada parte. */
  notify: (source?: SquadChangeSource) => void;
}

/**
 * Lo que se guarda desde «Plantilla», con su aviso de éxito o de error: visibilidad, tamaño de la convocatoria, códigos
 * personales, posición de los que no la tienen, edición de una ficha (con su formulario), bajas y reincorporaciones.
 */
export function useSquadPlayerActions({ squadId, detail, busy, changed, notify }: SquadPlayerActionsOptions) {
  const auth = useAuthStore();
  const error = ref<string | null>(null);
  const notice = ref<string | null>(null);

  async function act(fn: () => Promise<string | void>) {
    busy.value = true;
    error.value = null;
    notice.value = null;
    try {
      notice.value = (await fn()) || null;
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  function showNotice(text: string) {
    error.value = null;
    notice.value = text;
  }

  function showError(text: string) {
    notice.value = null;
    error.value = text;
  }

  // --- Invitaciones personales ---
  async function generateCode(player: SquadPlayerDto) {
    if (player.inviteCode && !(await confirmDialog({ title: `Nuevo código para ${player.fullName}`, message: 'El código anterior de este jugador dejará de ser válido.', confirmLabel: 'Generar' }))) return;
    void act(async () => {
      detail.value = await api.squads.generatePlayerInviteCode(squadId.value, player.id);
      return `Código personal generado para ${player.fullName}. Entrégaselo solo a este jugador.`;
    });
  }

  // --- Visibilidad ---
  function setVisibility(visibility: SquadVisibility) {
    if (detail.value?.summary.visibility === visibility) return;
    void act(async () => {
      detail.value = await api.squads.setVisibility(squadId.value, visibility);
      await auth.refreshAccount();
      return visibility === 'Public'
        ? 'La plantilla ya acepta solicitudes: quien quiera ver el acta interna o el vídeo de un partido se lo pedirá al club.'
        : 'La plantilla vuelve a ser privada: nadie puede pedir acceso (los pases que ya diste siguen valiendo).';
    });
  }

  // --- Convocatorias: a cuántos se convoca (null: se pregunta en cada una) ---
  function saveCallUpSize(size: number | null) {
    void act(async () => {
      detail.value = await api.squads.setCallUpSize(squadId.value, size);
      return size
        ? `Las convocatorias serán siempre de ${size}: no se podrá marcar a más y, si se envía con menos, se avisará de que faltan jugadores.`
        : 'En cada convocatoria se preguntará a cuántos convocas.';
    });
  }

  // --- Proveedor: las fichas de la federación ---
  function onFederationImported(fresh: SquadDetailDto) {
    detail.value = fresh;
    notify();
  }

  // --- Fichas ---
  function setPosition(player: SquadPlayerDto, position: Position | null) {
    if (!position) return;
    void act(async () => {
      await api.squads.updatePlayer(squadId.value, player.id, { fullName: player.fullName, position, shirtNumber: player.shirtNumber });
      await changed();
      return `${player.fullName}: ${positionLabels[position].toLowerCase()}.`;
    });
  }

  const editingId = ref<string | null>(null);
  const edit = reactive<PlayerForm>({ fullName: '', position: '', shirtNumber: '' });

  function startEdit(player: SquadPlayerDto) {
    editingId.value = player.id;
    edit.fullName = player.fullName;
    edit.position = player.position ?? '';
    edit.shirtNumber = player.shirtNumber ?? '';
  }

  function saveEdit() {
    const id = editingId.value;
    if (!id) return;
    void act(async () => {
      await api.squads.updatePlayer(squadId.value, id, toRequest(edit));
      editingId.value = null;
      await changed();
    });
  }

  async function remove(player: SquadPlayerDto) {
    const ok = await confirmDialog({
      title: `Dar de baja a ${player.fullName}`,
      message: 'Ya no se podrá convocar, alinear ni citar a entrenamientos, y si tiene cuenta deja de ver la plantilla. Sigue en la lista, en «De baja», con sus actas, su asistencia y sus estadísticas, y se le puede reincorporar.',
      confirmLabel: 'Dar de baja',
      danger: true,
    });
    if (!ok) return;
    void act(async () => {
      await api.squads.removePlayer(squadId.value, player.id);
      await changed();
      return `${player.fullName} ha causado baja.`;
    });
  }

  async function reinstate(player: SquadPlayerDto) {
    const ok = await confirmDialog({
      title: `Reincorporar a ${player.fullName}`,
      message: 'Vuelve a la plantilla con todo su historial: se le podrá convocar, alinear y citar a entrenamientos. Si tenía la cuenta vinculada, recupera el acceso.',
      confirmLabel: 'Reincorporar',
    });
    if (!ok) return;
    void act(async () => {
      await api.squads.reinstatePlayer(squadId.value, player.id);
      await changed();
      return `${player.fullName} vuelve a la plantilla.`;
    });
  }

  return {
    error,
    notice,
    showNotice,
    showError,
    generateCode,
    setVisibility,
    saveCallUpSize,
    onFederationImported,
    setPosition,
    editingId,
    edit,
    startEdit,
    saveEdit,
    remove,
    reinstate,
  };
}
