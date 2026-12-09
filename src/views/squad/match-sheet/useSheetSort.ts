import { computed, ref, watch, type Ref } from 'vue';
import { useSort, type SortValue } from '@/composables/useSort';
import { numericColumns, type SheetSortKey } from './sheetGrid';
import type { Row } from './sheetRows';

const sheetGetters = {
  player: (r: Row) => r.player.fullName,
  played: (r: Row) => Number(r.played),
  dorsal: (r: Row) => r.officialShirt,
  started: (r: Row) => Number(r.started),
  minutes: (r: Row) => r.minutesPlayed,
  yellowCards: (r: Row) => r.yellowCards,
  redCard: (r: Row) => Number(r.redCard),
  rating: (r: Row) => r.rating,
  ...Object.fromEntries(numericColumns.map((column) => [column.key, (r: Row) => r[column.key] ?? null])),
} as Record<SheetSortKey, (r: Row) => SortValue>;

/**
 * Se ordena por cualquier columna, también mientras se edita: el orden se fija al pulsar la cabecera y cada vez que
 * llegan filas nuevas (al cargar, guardar o deshacer), así que lo que se escribe no mueve ninguna fila hasta el
 * siguiente clic. Cuando se agrupa, el orden se aplica dentro de cada posición.
 */
export function useSheetSort(rows: Ref<Row[]>) {
  const { sorted, sortKey, sortDesc, sortBy } = useSort<Row, SheetSortKey>(rows, sheetGetters, 'player', { desc: false, ascendingFirst: ['player', 'dorsal'] });
  const frozenOrder = ref<string[]>([]);
  const freezeOrder = () => { frozenOrder.value = sorted.value.map((r) => r.squadPlayerId); };
  watch(rows, freezeOrder, { immediate: true });
  function sortSheet(key: SheetSortKey) {
    sortBy(key);
    freezeOrder();
  }
  const sortedRows = computed(() => {
    const rank = new Map(frozenOrder.value.map((id, index) => [id, index]));
    return rows.value
      .map((row, index) => ({ row, at: rank.get(row.squadPlayerId) ?? frozenOrder.value.length + index }))
      .sort((a, b) => a.at - b.at)
      .map(({ row }) => row);
  });

  return { sortKey, sortDesc, sortSheet, sortedRows };
}
