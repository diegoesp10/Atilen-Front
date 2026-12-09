import { computed, ref, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import { useAlertsStore } from '@/stores/alerts';
import type { CallUpResponse, MatchCallUpDto } from '@/types/api';
import type { CallUpDraft } from './useCallUpDraft';

/**
 * Lo que se hace con la convocatoria: guardar el borrador, enviarla, modificar la enviada (o cancelar los cambios),
 * reenviarla a quien no la ha abierto y, el jugador, firmarla o darse por enterado. Una sola acción a la vez; touch
 * avisa al panel de cada una, para que una recarga en segundo plano que llegue después no la pise.
 */
export function useCallUpActions(opts: {
  squadId: () => string;
  matchId: () => string;
  data: Ref<MatchCallUpDto | null>;
  run: () => Promise<unknown>;
  editing: Ref<boolean>;
  draft: Pick<CallUpDraft, 'called' | 'size' | 'dirty' | 'sizeBlocked' | 'take' | 'openSizeAsk' | 'request'>;
  touch: () => void;
}) {
  const { squadId, matchId, data, run, editing, draft, touch } = opts;
  const { called, size, dirty, sizeBlocked, take, openSizeAsk, request } = draft;
  const alerts = useAlertsStore();

  const busy = ref<'draft' | 'publish' | 'respond' | 'resend' | null>(null);
  const actionError = ref<string | null>(null);
  const reviewOpen = ref(false);

  // Por qué no se puede guardar o enviar todavía (los botones lo dicen al pasar por encima).
  const draftBlocked = computed(() => {
    if (busy.value !== null) return 'Espera a que termine lo que se está guardando';
    if (!dirty.value) return 'No has cambiado nada';
    return sizeBlocked.value;
  });
  const sendBlocked = computed(() => {
    if (busy.value !== null) return 'Espera a que termine lo que se está guardando';
    if (called.value.size === 0) return 'Convoca al menos a un jugador';
    if (data.value?.status === 'Published' && !dirty.value) return 'No has cambiado nada';
    return sizeBlocked.value;
  });

  async function save(publish: boolean) {
    if (!data.value) return;
    touch();
    busy.value = publish ? 'publish' : 'draft';
    actionError.value = null;
    try {
      data.value = await api.trainings.saveCallUp(squadId(), matchId(), request(publish));
      reviewOpen.value = false;
      editing.value = false;
    } catch (e) {
      actionError.value = errorMessage(e);
      reviewOpen.value = false;
    } finally {
      busy.value = null;
    }
  }

  // Abrir la convocatoria enviada para cambiarla: se parte de lo enviado (sin quien ya no puede ir).
  function startEditing() {
    if (!data.value) return;
    take(data.value, false);
    editing.value = true;
    if (!data.value.sizeFixed && size.value === null) openSizeAsk();
  }
  async function stopEditing() {
    if (dirty.value) {
      const ok = await confirmDialog({ title: 'Cancelar los cambios', message: 'Se descarta lo que has cambiado y la convocatoria se queda como se envió.', confirmLabel: 'Descartar los cambios' });
      if (!ok) return;
    }
    editing.value = false;
    if (data.value) take(data.value, false);
  }

  // Con cuenta, le ha llegado y todavía no la ha abierto: a quien se le puede reenviar.
  const unseen = computed(() => (data.value?.entries ?? []).filter((e) => e.linked && e.sentAt && !e.seenAt).length);

  async function resend() {
    if (!data.value) return;
    const ok = await confirmDialog({ title: 'Reenviar la convocatoria', message: `Le vuelve a llegar el aviso a ${unseen.value === 1 ? 'el jugador que todavía no la ha abierto' : `los ${unseen.value} jugadores que todavía no la han abierto`}.`, confirmLabel: 'Reenviar' });
    if (!ok) return;
    touch();
    busy.value = 'resend';
    actionError.value = null;
    try {
      data.value = await api.trainings.resendCallUp(squadId(), matchId());
    } catch (e) {
      actionError.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  // Al firmar se vuelve a pedir la convocatoria al momento: la firma sale ya en la lista, con lo que hayan firmado los demás.
  async function respond(response: CallUpResponse) {
    if (!data.value?.id) return;
    touch();
    busy.value = 'respond';
    actionError.value = null;
    try {
      await api.trainings.respondCallUp(data.value.id, response);
      await run();
      void alerts.load();
    } catch (e) {
      actionError.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  return { busy, actionError, reviewOpen, draftBlocked, sendBlocked, unseen, save, startEditing, stopEditing, resend, respond };
}
