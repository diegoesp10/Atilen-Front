import { computed, getCurrentScope, nextTick, onScopeDispose, ref, shallowRef, watch, type ShallowRef } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import type { SelectOption } from '@/components/ui/select';
import { useTimeReached } from '@/composables/useTimeReached';
import { useAuthStore } from '@/stores/auth';
import type { MatchSheetDto, MatchSheetEntryInput } from '@/types/api';
import { positionLabels } from '@/utils/format';
import { readDraft, writeDraft } from './sheetDraft';
import { conflictsOf, localLines, sameEntry, withLocal, type LocalLine } from './sheetMerge';
import { cannotPlay, fromSheet, onPlayedChange, suspendedText, toEntry, type Row } from './sheetRows';
import { useOfficialFill } from './useOfficialFill';

// Sin cobertura (o con el servidor sin responder), se vuelve a probar cada vez más espaciado, y en cuanto el navegador dice
// que hay conexión.
const RETRY_MS = [2_000, 4_000, 8_000, 15_000, 30_000];
// Otro ha guardado mientras tanto alguna de las líneas que se mandan (al comprobarlo o, a la vez, en la base).
const CHANGED_MEANWHILE = new Set(['sheet.changed_meanwhile', 'common.concurrent_change']);
// Para el servidor aún no es la hora del partido (el reloj del móvil va por delante): se vuelve a probar en un rato.
const NOT_STARTED = 'sheet.match_not_started';

/**
 * El acta interna que rellena el cuerpo técnico: las filas que se editan, quién sale en ella, la precarga con el acta
 * oficial y el guardado. Vive en la página y no en su pestaña, para que lo escrito sin guardar siga ahí al volver de otra.
 *
 * Lo escrito se guarda también en este navegador (sheetDraft): cerrar la página o quedarse sin batería no lo pierde. Al
 * guardar solo van las líneas cambiadas, cada una con la versión sobre la que se escribió: si otro la ha guardado mientras
 * tanto, la API no la pisa y aquí se enseñan las dos para elegir. Sin cobertura, el acta se queda pendiente en el móvil y
 * se manda sola en cuanto la haya, también al volver a abrir la página.
 *
 * Se abre a la hora del partido, sin esperar al resultado: se va rellenando mientras se juega. Antes, el cuerpo técnico
 * recibe esa hora (opensAt) y el acta se abre sola al llegar, también con la copia del móvil y sin conexión.
 */
export function useInternalSheet(props: Readonly<{ squadId: string; matchId: string }>, data: ShallowRef<MatchSheetDto | null>) {
  const auth = useAuthStore();
  const owner = computed(() => auth.account?.coach?.id ?? auth.account?.club?.id ?? null);

  const rows = ref<Row[]>([]);
  /** Lo último que se sabe guardado, por jugador: lo distinto en las filas es lo que ha cambiado este móvil. */
  const saved = shallowRef(new Map<string, Row>());
  const added = ref<string[]>([]);
  /** Se pulsó «Guardar acta» y aún no ha llegado al servidor. */
  const pending = ref(false);
  /** Lo pendiente no sale porque no hay conexión. */
  const offline = ref(false);
  /** Cuándo se escribió lo que había sin guardar en este navegador al abrir el acta. */
  const recoveredAt = ref<string | null>(null);
  const saving = ref(false);
  const savedNotice = ref(false);
  const saveError = ref<string | null>(null);
  const lineErrors = ref<string[]>([]);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let retry = 0;
  let disposed = false;

  let restored = false;
  let rebaseNext: Set<string> | undefined;
  watch(data, (sheet) => {
    if (!sheet) return;
    const lines = restored ? localLines(rows.value, saved.value) : restoreDraft();
    const fresh = fromSheet(sheet);
    saved.value = new Map(fresh.map((row) => [row.squadPlayerId, row]));
    rows.value = withLocal(fresh, lines, rebaseNext);
    rebaseNext = undefined;
  }, { immediate: true });

  function restoreDraft(): LocalLine[] {
    restored = true;
    const draft = owner.value ? readDraft(props.squadId, props.matchId, owner.value) : null;
    if (!draft) return [];
    added.value = draft.added;
    pending.value = draft.pending;
    if (draft.lines.length > 0) recoveredAt.value = draft.updatedAt;
    return draft.lines;
  }

  const opened = useTimeReached(() => data.value?.opensAt);
  const canEdit = computed(() => (data.value?.canEdit ?? false) || opened.value);
  /** Cuándo se abre el acta interna, mientras no se haya abierto: el partido no ha empezado. */
  const opensAt = computed(() => (canEdit.value ? null : (data.value?.opensAt ?? null)));
  const changed = computed(() => (canEdit.value ? localLines(rows.value, saved.value) : []));
  /** Lo escrito en la tabla y todavía sin guardar. */
  const unsaved = computed(() => changed.value.length > 0);
  /** Líneas que otro ha guardado después de que este móvil empezara a cambiarlas: hay que elegir antes de guardar. */
  const conflicts = computed(() => (canEdit.value ? conflictsOf(rows.value, saved.value) : []));
  const playedRows = computed(() => rows.value.filter((r) => r.played));

  watch([changed, added, pending], () => {
    if (!restored || !owner.value || !canEdit.value) return;
    const lines = changed.value;
    writeDraft(props.squadId, props.matchId, lines.length > 0 || pending.value
      ? { owner: owner.value, updatedAt: new Date().toISOString(), pending: pending.value, lines, added: added.value }
      : null);
  });

  // El acta se prepara con la convocatoria del partido: salen los convocados y lo que ya estaba apuntado. Si a última hora
  // jugó alguien más de la plantilla, se añade a mano. Sin convocatoria (partidos de antes) sale toda la plantilla.
  const hasCallUp = computed(() => data.value?.hasCallUp ?? false);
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

  const draftRestored = computed(() => recoveredAt.value !== null);
  const official = useOfficialFill({ data, rows, canEdit, hasCallUp, added, draftRestored });
  const { clearOfficialMarks } = official;

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function schedule(delay: number) {
    clearTimer();
    if (!disposed) timer = setTimeout(() => void save(), delay);
  }

  /** Las líneas cambiadas y, aunque no se hayan tocado, las que tienen acciones del vídeo: guardar es hacerlas suyas. */
  function toSend(): MatchSheetEntryInput[] {
    const lines = new Map(changed.value.map((line) => [line.entry.squadPlayerId, line]));
    for (const row of rows.value)
      if (row.played && row.actionsFromVideo && !lines.has(row.squadPlayerId)) lines.set(row.squadPlayerId, { base: row.version, entry: toEntry(row) });
    return [...lines.values()].map((line) => ({ ...line.entry, baseVersion: line.base }));
  }

  /** autoRetry: tras un choque que no toca lo de este móvil, se vuelve a guardar una vez sin preguntar. */
  async function save(autoRetry = true) {
    if (saving.value || !canEdit.value) return;
    clearTimer();
    savedNotice.value = false;
    saveError.value = null;
    lineErrors.value = [];
    if (conflicts.value.length > 0) {
      pending.value = false;
      return;
    }
    const entries = toSend();
    if (entries.length === 0) {
      pending.value = false;
      savedNotice.value = true;
      return;
    }

    pending.value = true;
    saving.value = true;
    let again = false;
    try {
      const result = await api.squads.recordSheet(props.squadId, props.matchId, entries);
      const sent = new Map(entries.map((entry) => [entry.squadPlayerId, entry]));
      rebaseNext = new Set(rows.value
        .filter((r) => sent.has(r.squadPlayerId) && !sameEntry(toEntry(r), sent.get(r.squadPlayerId)!))
        .map((r) => r.squadPlayerId));
      pending.value = false;
      offline.value = false;
      retry = 0;
      recoveredAt.value = null;
      data.value = result;
      clearOfficialMarks();
      savedNotice.value = true;
    } catch (e) {
      again = await onFailure(e, entries, autoRetry);
    } finally {
      saving.value = false;
    }
    if (again) await save(false);
  }

  /** Si se puede volver a guardar ya (el choque no tocaba lo de este móvil). */
  async function onFailure(e: unknown, entries: MatchSheetEntryInput[], autoRetry: boolean): Promise<boolean> {
    const failure = e instanceof ApiError ? e : null;
    const status = failure?.status ?? 0;
    if (status === 0 || status === 429 || status >= 500) {
      // Sin cobertura o el servidor no responde: sigue en este móvil y sale solo.
      offline.value = status === 0;
      schedule(RETRY_MS[Math.min(retry++, RETRY_MS.length - 1)]);
      return false;
    }
    if (failure?.code === NOT_STARTED) {
      schedule(RETRY_MS[RETRY_MS.length - 1]);
      return false;
    }
    // La sesión ha caducado: sigue pendiente y sale al volver a entrar.
    if (status !== 401) pending.value = false;
    if (failure?.code && CHANGED_MEANWHILE.has(failure.code)) return await reloadAfterChange(failure, autoRetry);
    saveError.value = errorMessage(e);
    if (failure) {
      lineErrors.value = Object.entries(failure.fieldErrors).flatMap(([field, messages]) => {
        const index = /entries\[(\d+)\]/i.exec(field)?.[1];
        const id = index !== undefined ? entries[Number(index)]?.squadPlayerId : undefined;
        const who = id ? rows.value.find((r) => r.squadPlayerId === id)?.player.fullName : null;
        return messages.map((message) => (who ? `${who}: ${message}` : message));
      });
    }
    return false;
  }

  // Lo de los demás se pone debajo de lo de este móvil: si no choca con nada de lo cambiado aquí, se guarda sin preguntar;
  // si choca, se enseñan las dos versiones de esas líneas.
  async function reloadAfterChange(failure: ApiError, autoRetry: boolean) {
    try {
      data.value = await api.squads.sheet(props.squadId, props.matchId);
    } catch {
      saveError.value = errorMessage(failure);
      return false;
    }
    // Las filas se rehacen con lo que llega (el watch de data) antes de mirar si choca algo.
    await nextTick();
    if (conflicts.value.length > 0) return false;
    if (autoRetry) return true;
    saveError.value = errorMessage(failure);
    return false;
  }

  /** Para esa línea vale lo de este móvil: se guardará encima de lo que guardó el otro. */
  function keepMine(id: string) {
    const row = rows.value.find((r) => r.squadPlayerId === id);
    const current = saved.value.get(id);
    if (row && current) row.version = current.version;
  }

  /** Para esa línea vale lo que guardó el otro: lo de este móvil se descarta. */
  function takeSaved(id: string) {
    const index = rows.value.findIndex((r) => r.squadPlayerId === id);
    const current = saved.value.get(id);
    if (index >= 0 && current) rows.value[index] = { ...current };
  }

  /** El vídeo ha volcado datos al acta: se enseña tal como ha quedado guardada (su panel avisa antes si había cambios). */
  function onVideoApplied(sheet: MatchSheetDto) {
    discardLocal();
    data.value = sheet;
  }

  function discardLocal() {
    clearTimer();
    rows.value = [...saved.value.values()].map((row) => ({ ...row }));
    added.value = [];
    pending.value = false;
    offline.value = false;
    recoveredAt.value = null;
    clearOfficialMarks();
    savedNotice.value = false;
    saveError.value = null;
    lineErrors.value = [];
  }

  const onOnline = () => {
    if (!pending.value) return;
    retry = 0;
    void save();
  };
  // Cerrar la página con el acta sin mandar: se avisa (se mandaría al volver a abrirla en este navegador).
  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!pending.value) return;
    event.preventDefault();
    event.returnValue = '';
  };
  window.addEventListener('online', onOnline);
  window.addEventListener('beforeunload', onBeforeUnload);
  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true;
      clearTimer();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeunload', onBeforeUnload);
    });
  }

  // Lo que quedó pendiente al cerrar la página sale en cuanto llega el acta (con sus filas ya rehechas: va después).
  let resent = false;
  watch(data, (sheet) => {
    if (resent || !sheet) return;
    resent = true;
    if (pending.value && canEdit.value) void save();
  }, { immediate: true });

  const withVideoActions = computed(() => playedRows.value.filter((r) => r.actionsFromVideo).length);
  /** Cuándo se guardó lo que hay ahora en cada línea, por jugador: para enseñarlo junto a lo que otro guardó. */
  const savedAt = computed(() =>
    Object.fromEntries((data.value?.entries ?? []).flatMap((e) => (e.performance ? [[e.player.id, e.performance.updatedAt]] : []))));

  return {
    rows,
    canEdit,
    opensAt,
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
    saved: savedNotice,
    saveError,
    lineErrors,
    pending,
    offline,
    recoveredAt,
    conflicts,
    savedAt,
    keepMine,
    takeSaved,
    onVideoApplied,
    reset: discardLocal,
    save: () => save(),
    withVideoActions,
  };
}
