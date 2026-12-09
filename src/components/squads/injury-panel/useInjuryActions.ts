import { computed, ref, type Ref, type ShallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import type { InjuryDto, InjuryHistoryEntryDto, InjuryProposalDto } from '@/types/api';
import { closeBlocked as closeBlockedOf, removeMessage } from './injuryPanel';

/**
 * Lo que se hace con las lesiones desde el panel, una cosa a la vez: dar el alta con su día (por defecto hoy, que cierra
 * el contador; siempre se confirma), deshacerla, borrar una lesión, descartar una posible lesión y poner al día las
 * pruebas e informes. Cada acción que sale bien pone la lista nueva y avisa de que ha cambiado.
 */
export function useInjuryActions(opts: {
  squadId: () => string;
  today: string;
  entries: Readonly<Ref<InjuryHistoryEntryDto[]>>;
  proposals: ShallowRef<InjuryProposalDto[]>;
  fetchProposals: () => Promise<void>;
  apply: (list: InjuryDto[], awaited?: boolean) => Promise<void>;
  changed: () => void;
}) {
  const { squadId, today, entries, proposals, fetchProposals, apply, changed } = opts;
  const busy = ref(false);
  const error = ref<string | null>(null);

  async function act(fn: () => Promise<InjuryDto[]>) {
    busy.value = true;
    error.value = null;
    try {
      await apply(await fn(), true);
      changed();
      return true;
    } catch (e) {
      error.value = errorMessage(e);
      return false;
    } finally {
      busy.value = false;
    }
  }

  function onDocuments(list: InjuryDto[]) {
    void apply(list);
    changed();
  }

  async function dismissProposal(p: InjuryProposalDto) {
    const ok = await confirmDialog({
      title: `Descartar la posible lesión de ${p.playerName}`,
      message: 'No se volverá a proponer por este partido. Si al final resulta que sí se lesionó, regístrala como una lesión más.',
      confirmLabel: 'Descartar',
    });
    if (!ok) return;
    busy.value = true;
    error.value = null;
    try {
      proposals.value = await api.squads.dismissInjuryProposal(squadId(), p.id);
      changed();
    } catch (e) {
      error.value = errorMessage(e);
      void fetchProposals();
    } finally {
      busy.value = false;
    }
  }

  // --- Alta ---
  const closing = ref<InjuryDto | null>(null);
  const returnedOn = ref(today);
  function openClose(injury: InjuryDto) {
    closing.value = injury;
    returnedOn.value = today;
    error.value = null;
  }
  const closeBlocked = computed(() => closeBlockedOf(closing.value, returnedOn.value, today, busy.value));
  async function confirmClose() {
    const injury = closing.value;
    if (!injury || closeBlocked.value) return;
    if (await act(() => api.squads.closeInjury(squadId(), injury.id, returnedOn.value))) closing.value = null;
  }

  async function reopen(injury: InjuryDto) {
    const ok = await confirmDialog({
      title: `Deshacer el alta de ${injury.playerName}`,
      message:
        'Solo si el alta se dio por error: la lesión vuelve a estar abierta y sigue contando los días desde el parte. Si ha vuelto a lesionarse después de recuperarse, registra una recaída: así queda lo que tardó en recuperarse la primera vez.',
      confirmLabel: 'Deshacer el alta',
    });
    if (!ok) return;
    void act(() => api.squads.reopenInjury(squadId(), injury.id));
  }

  async function remove(injury: InjuryDto) {
    if (!(await confirmDialog({ title: `Borrar la lesión de ${injury.playerName}`, message: removeMessage(injury, entries.value), confirmLabel: 'Borrar', danger: true }))) return;
    void act(() => api.squads.deleteInjury(squadId(), injury.id));
  }

  return { busy, error, onDocuments, dismissProposal, closing, returnedOn, openClose, closeBlocked, confirmClose, reopen, remove };
}
