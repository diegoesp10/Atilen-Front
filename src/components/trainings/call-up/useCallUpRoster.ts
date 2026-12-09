import { computed, ref, type Ref } from 'vue';
import { useGroupByPosition } from '@/composables/usePositionGrouping';
import type { CallUpEntryDto, MatchCallUpDto, Position } from '@/types/api';
import { filterChoicesOf, filterOptionsOf, filterTests, positionGroupsOf, type CallUpFilter, type CallUpGroup } from './callUp';

/**
 * La lista de la plantilla en la convocatoria: por nombre, por posición (cuántos van de cada una) si se agrupa, con los
 * de baja aparte, y el filtro del cuerpo técnico con la convocatoria enviada (quién la ha visto, quién ha respondido, a
 * quién le falta firmar).
 */
export function useCallUpRoster(opts: {
  data: Ref<MatchCallUpDto | null>;
  editable: Readonly<Ref<boolean>>;
  shownCalled: Readonly<Ref<Set<string>>>;
  positionOf: Readonly<Ref<Record<string, Position | null>>>;
}) {
  const { data, editable, shownCalled, positionOf } = opts;
  const sorted = computed(() => [...(data.value?.entries ?? [])].sort((a, b) => a.playerName.localeCompare(b.playerName, 'es')));

  // Por posición, como en la plantilla: cuántos van de cada una.
  const groupByPosition = useGroupByPosition('call-up', true);
  const filter = ref<CallUpFilter>('all');
  // Mientras se modifica, la lista entera: hace falta para meter o quitar a quien sea.
  const showsFilter = computed(() => !!(data.value?.canEdit || data.value?.canSupervise) && data.value.status === 'Published' && !editable.value);
  const activeFilter = computed<CallUpFilter>(() => (showsFilter.value ? filter.value : 'all'));
  const filterOptions = computed(() => filterOptionsOf(data.value?.entries ?? []));
  const filterEmpty = computed(() => filterOptions.value.find((o) => o.key === activeFilter.value)?.empty ?? '');
  const filterChoices = computed(() => filterChoicesOf(filterOptions.value, filter.value));

  const shown = (entries: CallUpEntryDto[]) => (activeFilter.value === 'all' ? entries : entries.filter(filterTests[activeFilter.value]));
  const calledIn = (entries: CallUpEntryDto[]) => entries.filter((e) => shownCalled.value.has(e.squadPlayerId)).length;
  const positionGroups = (list: CallUpEntryDto[]) => positionGroupsOf(list, positionOf.value, calledIn);
  // Quien causó baja después del partido sigue en la convocatoria que se le hizo (es historial), en su grupo «De baja».
  const current = computed(() => sorted.value.filter((e) => !e.left));
  // Cuántos van de cada posición: con toda la plantilla, haya o no filtro.
  const byPosition = computed(() => positionGroups(current.value));
  const groups = computed<CallUpGroup[]>(() => {
    const list = shown(current.value);
    const left = shown(sorted.value.filter((e) => e.left));
    return [
      ...(groupByPosition.value ? positionGroups(list) : [{ key: 'all', label: '', short: '', entries: list, called: calledIn(list) }]),
      ...(left.length > 0 ? [{ key: 'left', label: 'De baja', short: 'Baja', entries: left, called: calledIn(left) }] : []),
    ].filter((g) => activeFilter.value === 'all' || g.entries.length > 0);
  });

  return { sorted, groupByPosition, filter, showsFilter, activeFilter, filterEmpty, filterChoices, byPosition, groups };
}
