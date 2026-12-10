import { computed, ref, shallowRef, type Ref } from 'vue';
import type { InjuryFormMode, InjuryFormPreset } from '@/components/squads/injury-form/injuryForm';
import type { InjuryDto, InjuryHistoryEntryDto, InjuryProposalDto, SquadPlayerDto } from '@/types/api';
import { proposalOccasion } from '@/utils/injuryOccasion';
import { formStartMinOf, openInjuryOf, proposalPreset } from './injuryPanel';

/**
 * El formulario de la lesión: nueva, corrección o recaída, con dónde se lesionó; también la que se registra desde una
 * posible lesión de la crónica o la que se enlaza con la lesión que ya tiene abierta. Lo último que se abrió se queda
 * mientras se cierra, para que el formulario no cambie al irse.
 */
export function useInjuryForm(opts: {
  playerId: () => string | null | undefined;
  players: () => SquadPlayerDto[];
  today: string;
  entries: Readonly<Ref<InjuryHistoryEntryDto[]>>;
  active: Readonly<Ref<InjuryHistoryEntryDto[]>>;
  error: Ref<string | null>;
}) {
  const { playerId, players, today, entries, active, error } = opts;
  const formOpen = ref(false);
  const formState = shallowRef<{ mode: InjuryFormMode; target: InjuryDto | null; preset: InjuryFormPreset | null }>({ mode: 'new', target: null, preset: null });
  const formPlayers = computed(() => players().filter((p) => p.status === 'Active'));
  const injuredPlayerIds = computed(() => active.value.map((e) => e.injury.squadPlayerId));
  const formStartMin = computed(() => formStartMinOf(formState.value.mode, formState.value.target, entries.value));

  function openFormWith(mode: InjuryFormMode, target: InjuryDto | null, preset: InjuryFormPreset | null = null) {
    error.value = null;
    formState.value = { mode, target, preset };
    formOpen.value = true;
  }
  const openNew = (forPlayer: string | null = playerId() ?? null) => openFormWith('new', null, { squadPlayerId: forPlayer, lockPlayer: !!playerId() });
  const openEdit = (injury: InjuryDto) => openFormWith('edit', injury);
  const openRelapse = (injury: InjuryDto) => openFormWith('relapse', injury);
  const openProposal = (p: InjuryProposalDto) => openFormWith('new', null, proposalPreset(p, today));

  // Ya tiene una lesión abierta y no puede tener dos: si es esa misma, queda como la de ese partido y la posible lesión,
  // registrada con ella.
  function linkProposal(p: InjuryProposalDto) {
    const open = openInjuryOf(entries.value, p.squadPlayerId);
    if (open) openFormWith('edit', open, { occasion: proposalOccasion(p), lockOccasion: true, proposal: p });
  }

  return { formOpen, formState, formPlayers, injuredPlayerIds, formStartMin, openNew, openEdit, openRelapse, openProposal, linkProposal };
}
