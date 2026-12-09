import { computed, ref, watch, type ShallowRef } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import type { MatchSheetDto } from '@/types/api';
import { positionLabels } from '@/utils/format';
import { cannotPlay, fromSheet, onPlayedChange, suspendedText, toEntry, type Row } from './sheetRows';
import { useOfficialFill } from './useOfficialFill';

/**
 * El acta interna que rellena el cuerpo técnico: las filas que se editan (el borrador de lo guardado), quién sale en ella,
 * la precarga con el acta oficial y el guardado. Vive en la página y no en su pestaña, para que lo escrito sin guardar
 * siga ahí al volver de otra pestaña.
 */
export function useInternalSheet(props: Readonly<{ squadId: string; matchId: string }>, data: ShallowRef<MatchSheetDto | null>) {
  const rows = ref<Row[]>([]);
  watch(data, (sheet) => { if (sheet) rows.value = fromSheet(sheet); }, { immediate: true });

  const canEdit = computed(() => data.value?.canEdit ?? false);
  /** Lo escrito en la tabla y todavía sin guardar (volcar la propuesta del vídeo recarga el acta). */
  const unsaved = computed(() => !!data.value && canEdit.value
    && JSON.stringify(rows.value.map(toEntry)) !== JSON.stringify(fromSheet(data.value).map(toEntry)));
  const playedRows = computed(() => rows.value.filter((r) => r.played));

  // El acta se prepara con la convocatoria del partido: salen los convocados y lo que ya estaba apuntado. Si a última hora
  // jugó alguien más de la plantilla, se añade a mano. Sin convocatoria (partidos de antes) sale toda la plantilla.
  const hasCallUp = computed(() => data.value?.hasCallUp ?? false);
  const added = ref<string[]>([]);
  const inSheet = (r: Row) => !hasCallUp.value || r.called || r.recorded || r.played || added.value.includes(r.squadPlayerId);
  const sheetRows = computed(() => rows.value.filter(inSheet));
  const calledCount = computed(() => rows.value.filter((r) => r.called).length);
  const addable = computed<SelectOption[]>(() =>
    rows.value
      .filter((r) => !inSheet(r))
      .sort((a, b) => a.player.fullName.localeCompare(b.player.fullName, 'es'))
      .map((r) => ({
        value: r.squadPlayerId,
        label: r.player.fullName,
        photo: r.player.photoUrl ?? null,
        group: r.player.position ? `${positionLabels[r.player.position]}s` : 'Sin posición',
        disabled: cannotPlay(r),
        hint: cannotPlay(r) ? `${suspendedText(r)}: no pudo jugar` : undefined,
      })),
  );
  function addPlayer(id: string | number | null) {
    const row = rows.value.find((r) => r.squadPlayerId === id);
    if (!row) return;
    added.value = [...added.value, row.squadPlayerId];
    row.played = true;
    onPlayedChange(row);
  }

  const official = useOfficialFill({ data, rows, canEdit, hasCallUp, added });
  const { clearOfficialMarks } = official;

  const saving = ref(false);
  const saved = ref(false);
  const saveError = ref<string | null>(null);
  const lineErrors = ref<string[]>([]);

  /** El vídeo ha volcado datos al acta: se enseña tal como ha quedado guardada. */
  function onVideoApplied(sheet: MatchSheetDto) {
    data.value = sheet;
    clearOfficialMarks();
    saved.value = false;
    saveError.value = null;
    lineErrors.value = [];
  }

  function reset() {
    if (data.value) rows.value = fromSheet(data.value);
    added.value = [];
    clearOfficialMarks();
    saved.value = false;
    saveError.value = null;
    lineErrors.value = [];
  }

  async function save() {
    saving.value = true;
    saved.value = false;
    saveError.value = null;
    lineErrors.value = [];
    try {
      const result = await api.squads.recordSheet(props.squadId, props.matchId, rows.value.map(toEntry));
      data.value = result;
      rows.value = fromSheet(result);
      clearOfficialMarks();
      saved.value = true;
    } catch (e) {
      saveError.value = errorMessage(e);
      if (e instanceof ApiError) {
        lineErrors.value = Object.entries(e.fieldErrors).flatMap(([field, messages]) => {
          const index = /entries\[(\d+)\]/i.exec(field)?.[1];
          const who = index !== undefined ? rows.value[Number(index)]?.player.fullName : null;
          return messages.map((message) => (who ? `${who}: ${message}` : message));
        });
      }
    } finally {
      saving.value = false;
    }
  }

  const withVideoActions = computed(() => playedRows.value.filter((r) => r.actionsFromVideo).length);

  return {
    rows,
    canEdit,
    unsaved,
    playedRows,
    hasCallUp,
    inSheet,
    sheetRows,
    calledCount,
    addable,
    addPlayer,
    ...official,
    saving,
    saved,
    saveError,
    lineErrors,
    onVideoApplied,
    reset,
    save,
    withVideoActions,
  };
}
