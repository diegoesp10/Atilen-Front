import { computed, ref, type Ref } from 'vue';
import { useSort } from '@/composables/useSort';
import type { InjuryHistoryEntryDto } from '@/types/api';

export type HistoryKey = 'type' | 'season' | 'start' | 'end' | 'days' | 'forecast';

/**
 * El historial del perfil: tabla ordenable (por defecto, del parte más reciente al más antiguo) y fila que se abre con el
 * detalle (una a la vez). El equipo sale debajo de la temporada solo si ha estado en más de uno.
 */
export function useHistoryTable(history: Readonly<Ref<InjuryHistoryEntryDto[]>>) {
  const teamNames = computed(() => new Set(history.value.map((e) => e.teamName)));
  const { sorted: sortedHistory, sortBy, state } = useSort<InjuryHistoryEntryDto, HistoryKey>(
    history,
    {
      type: (e) => e.injury.typeLabel,
      season: (e) => e.seasonLabel,
      start: (e) => e.injury.startedOn,
      end: (e) => e.injury.returnedOn,
      days: (e) => e.injury.daysOut,
      forecast: (e) => e.injury.initialExpectedDays ?? null,
    },
    'start',
    { ascendingFirst: ['type'] },
  );
  const openRow = ref<string | null>(null);
  const toggleRow = (id: string) => (openRow.value = openRow.value === id ? null : id);
  return { teamNames, sortedHistory, sortBy, state, openRow, toggleRow };
}
