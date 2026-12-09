import { computed, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import type { TrialPlayerDto } from '@/types/api';

/**
 * Los que están a prueba (los apunta la agenda), para «Añadir jugador»: uno de ellos pasa a la plantilla con su
 * historial. Sin la lista de prueba, se añade igual a mano. Solo la pide quien gestiona la plantilla.
 */
export function useTrialPlayers(squadId: Ref<string>, canManage: Ref<boolean>, revision: Ref<number>) {
  const trials = ref<TrialPlayerDto[]>([]);

  async function loadTrials(silent = false) {
    if (!canManage.value) return;
    try {
      trials.value = await api.trainings.trialPlayers(squadId.value, silent);
    } catch {
      if (!silent) trials.value = [];
    }
  }

  watch([canManage, squadId], () => void loadTrials(), { immediate: true });
  // El que pasa de prueba a la plantilla deja de estar «a prueba» (también si lo añade otro).
  watch(revision, () => void loadTrials(true));

  const waitingTrials = computed(() => trials.value.filter((t) => !t.promotedSquadPlayerId).length);

  return { trials, waitingTrials };
}
