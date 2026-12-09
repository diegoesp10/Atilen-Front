import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { useViewer } from '@/composables/useViewer';
import type { InjuryDto, InjuryHistoryEntryDto, InjuryProposalDto, PlayerInjuryHistoryDto } from '@/types/api';
import { isOpen } from './injuryPanel';

export interface InjuryPanelSource {
  readonly squadId: string;
  readonly canManage: boolean;
  readonly playerId?: string | null;
  readonly playerLeft?: boolean;
  readonly revision?: number;
}

/**
 * Las lesiones que enseña el panel: en el perfil, el historial del jugador en el club; en la plantilla, las de esta
 * temporada. Con ellas, las posibles lesiones que cuentan las crónicas (para quien registra las lesiones; el
 * administrador, solo para leer). Se vuelven a pedir al cambiar de plantilla o de jugador y, sin spinner, con cada
 * revisión de la plantilla. Al llegar con #lesiones baja al panel en cuanto lo tiene.
 */
export function useInjuryData(props: InjuryPanelSource) {
  const injuries = shallowRef<InjuryDto[]>([]);
  const profile = shallowRef<PlayerInjuryHistoryDto | null>(null);
  const loading = ref(true);
  const loadError = ref<string | null>(null);

  async function fetchList(silent = false) {
    if (props.playerId) profile.value = await api.squads.playerInjuryHistory(props.squadId, props.playerId);
    else injuries.value = await api.squads.injuries(props.squadId, silent);
  }

  async function load() {
    loading.value = true;
    loadError.value = null;
    try {
      await Promise.all([fetchList(), fetchProposals()]);
    } catch (e) {
      loadError.value = errorMessage(e);
    } finally {
      loading.value = false;
    }
    scrollToPanel();
  }
  onMounted(load);
  watch(() => [props.squadId, props.playerId], load);
  watch(
    () => props.revision,
    async () => {
      try {
        await Promise.all([fetchList(true), fetchProposals()]);
      } catch {
        // Se queda lo que se veía; la próxima vez que cambie algo se vuelve a pedir.
      }
    },
  );

  // El aviso de una posible lesión lleva aquí (#lesiones): el panel se carga después que la página, así que se baja a él al
  // tenerlo, y también si ya se estaba en la plantilla.
  const route = useRoute();
  function scrollToPanel() {
    if (props.playerId || route.hash !== '#lesiones') return;
    void nextTick(() => document.getElementById('lesiones')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  watch(() => route.hash, scrollToPanel);

  const entries = computed<InjuryHistoryEntryDto[]>(() =>
    props.playerId
      ? (profile.value?.injuries ?? [])
      : injuries.value.map((injury) => ({ injury, squadId: props.squadId, teamName: '', seasonLabel: '', otherSquad: false })),
  );
  const active = computed(() => entries.value.filter(isOpen));
  const history = computed(() => entries.value.filter((e) => !isOpen(e)));
  const totals = computed(() => profile.value?.totals ?? null);

  // Las pruebas e informes los abren el club, el cuerpo técnico y el propio jugador (que solo recibe las suyas); el
  // administrador ve que existen, pero no los abre.
  const { isAdmin } = useViewer();
  const canOpenDocuments = computed(() => props.canManage || !isAdmin.value);

  // Ninguna posible lesión cuenta como lesión hasta que se registra; si no fue así, se descarta y no se vuelve a proponer.
  const proposals = shallowRef<InjuryProposalDto[]>([]);
  async function fetchProposals() {
    if (!props.canManage && !isAdmin.value) {
      proposals.value = [];
      return;
    }
    try {
      proposals.value = await api.squads.injuryProposals(props.squadId);
    } catch {
      proposals.value = [];
    }
  }
  const visibleProposals = computed(() => (props.playerLeft ? [] : proposals.value.filter((p) => !props.playerId || p.squadPlayerId === props.playerId)));

  // Lo que devuelve una acción: en la plantilla, la lista nueva; en el perfil, se vuelve a pedir el historial (awaited:
  // esperando a tenerlo).
  async function apply(list: InjuryDto[], awaited = false) {
    if (!props.playerId) {
      injuries.value = list;
      return;
    }
    const refresh = fetchList().catch((e) => (loadError.value = errorMessage(e)));
    if (awaited) await refresh;
  }

  return {
    loading, loadError, entries, active, history, totals, canOpenDocuments, proposals, visibleProposals, fetchProposals, apply,
  };
}
