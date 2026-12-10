import { computed, ref, watch, type Ref, type ShallowRef } from 'vue';
import type { MatchSheetDto } from '@/types/api';
import { cannotPlay, differsFromOfficial, officialFields, officialValues, type Row } from './sheetRows';

/** Lo que hizo la última precarga o «Completar con el acta oficial». */
export interface OfficialFill { auto: boolean; added: number; updated: number; skipped: string[] }

/**
 * Precarga con el acta oficial cerrada: la titularidad, los minutos, los goles y las tarjetas de cada uno ya vienen de la
 * federación. Con el acta interna sin empezar, la tabla llega con ellos puestos (sin guardar: se revisa, se completa y se
 * guarda); con líneas ya guardadas, «Completar con el acta oficial» los pone encima de lo apuntado. Lo que cambia queda
 * resaltado hasta guardar o deshacer. A un sancionado sin línea no se le marca: no pudo jugar.
 *
 * Se llama después de cargar las filas desde `data`: su precarga tiene que ver ya las filas del acta que llega.
 */
export function useOfficialFill(sheet: {
  data: ShallowRef<MatchSheetDto | null>;
  rows: Ref<Row[]>;
  canEdit: Ref<boolean>;
  hasCallUp: Ref<boolean>;
  /** Los añadidos a mano al acta sin ir convocados: quien entra con el acta oficial se queda como ellos. */
  added: Ref<string[]>;
  /** Había lo escrito en este navegador sin guardar: manda eso, no la precarga. */
  draftRestored: Ref<boolean>;
}) {
  const { data, rows, canEdit, hasCallUp, added, draftRestored } = sheet;
  const hasOfficialLines = computed(() => rows.value.some((r) => r.official));
  const officialPending = computed(() => rows.value.filter(differsFromOfficial).length);

  const officialChanged = ref(new Set<string>());
  const officialFill = ref<OfficialFill | null>(null);

  function applyOfficial(auto = false) {
    const changed = new Set(officialChanged.value);
    const fill: OfficialFill = { auto, added: 0, updated: 0, skipped: [] };
    for (const row of rows.value) {
      if (!row.official) continue;
      if (cannotPlay(row)) {
        fill.skipped.push(row.player.fullName);
        continue;
      }
      const target = officialValues(row.official);
      const wasPlayed = row.played;
      const fields = officialFields.filter((field) => row[field] !== target[field]);
      if (fields.length === 0) continue;
      for (const field of fields) changed.add(`${row.squadPlayerId}:${field}`);
      Object.assign(row, target);
      if (wasPlayed) fill.updated++;
      else fill.added++;
      // Si no iba convocado, se queda en el acta como cuando se añade a mano.
      if (hasCallUp.value && !row.called && !added.value.includes(row.squadPlayerId)) added.value = [...added.value, row.squadPlayerId];
    }
    officialChanged.value = changed;
    officialFill.value = fill;
  }

  function clearOfficialMarks() {
    officialChanged.value = new Set();
    officialFill.value = null;
  }

  // Con el acta interna todavía vacía, llega ya precargada (una vez por visita: «Deshacer cambios» la deja vacía).
  let preloaded = false;
  watch(data, (sheet) => {
    if (preloaded || !sheet) return;
    preloaded = true;
    if (sheet.canEdit && sheet.officialSheet && !sheet.entries.some((e) => e.performance) && hasOfficialLines.value && !draftRestored.value) applyOfficial(true);
  }, { immediate: true });

  /** Los que jugaron según el acta oficial y no tienen ficha: sin ficha no hay línea. */
  const officialUnmatched = computed(() => (canEdit.value ? data.value?.officialUnmatched ?? [] : []));
  /** Marcados como que jugaron sin salir en el acta oficial cerrada: o no jugaron, o su ficha se llama distinto. */
  const playedNotInOfficial = computed(() =>
    (canEdit.value && data.value?.officialSheet && hasOfficialLines.value ? rows.value.filter((r) => r.played && !r.official).map((r) => r.player.fullName) : []));

  return { hasOfficialLines, officialPending, officialChanged, officialFill, applyOfficial, clearOfficialMarks, officialUnmatched, playedNotInOfficial };
}
