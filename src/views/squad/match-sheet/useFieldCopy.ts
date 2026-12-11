import { computed, readonly, ref, watch, type Ref, type ShallowRef } from 'vue';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import type { MatchSheetDto } from '@/types/api';
import { clearFieldFiles, prepareFieldFiles } from '@/utils/fieldFiles';
import { hasSheetCopies, readSheetCopy, writeSheetCopy, type SheetCopy } from '@/utils/sheetCopies';

/**
 * El acta interna en este móvil para abrirla sin conexión: una copia de la última que llegó del servidor y los archivos
 * de la app (el service worker). Se guarda con «Preparar para el campo» y, sin pedirlo, mientras haya algo sin enviar:
 * cerrar la app sin cobertura no impide volver a abrirla y seguir. Sin conexión, la página se abre con la copia.
 *
 * loadSheet carga el acta de la página; track, ya con el acta y lo pendiente del acta interna, mantiene la copia al día.
 */
export function useFieldCopy(props: Readonly<{ squadId: string; matchId: string }>) {
  const auth = useAuthStore();
  const owner = computed(() => auth.account?.coach?.id ?? auth.account?.club?.id ?? null);
  const copy = ref<SheetCopy | null>(owner.value ? readSheetCopy(props.squadId, props.matchId, owner.value) : null);
  /** La página se ha abierto con la copia porque no hay conexión: cuándo llegó del servidor lo que enseña. */
  const offlineSince = ref<string | null>(null);
  /** Se abrió con la copia, aunque luego haya vuelto la cobertura. */
  const openedWithCopy = ref(false);
  const preparing = ref(false);
  const prepareResult = ref<'ready' | 'failed' | null>(null);
  let data: ShallowRef<MatchSheetDto | null> | null = null;
  let unsentWork: Readonly<Ref<boolean>> | null = null;
  let fromCopy: MatchSheetDto | null = null;
  let filesSaved = false;

  /** El acta del servidor o, sin conexión, la copia de este móvil. */
  async function loadSheet(): Promise<MatchSheetDto> {
    try {
      return await api.squads.sheet(props.squadId, props.matchId);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 0 || !copy.value) throw e;
      offlineSince.value = copy.value.savedAt;
      openedWithCopy.value = true;
      fromCopy = copy.value.sheet;
      return fromCopy;
    }
  }

  function save(next: SheetCopy | null) {
    if (!writeSheetCopy(props.squadId, props.matchId, next)) return false;
    copy.value = next;
    if (!next && !hasSheetCopies()) void clearFieldFiles();
    return true;
  }
  const fresh = (sheet: MatchSheetDto, kept: boolean) => save(owner.value ? { owner: owner.value, savedAt: new Date().toISOString(), kept, sheet } : null);
  // La de quien escribe el acta: ya abierta o, antes del partido, la que se abrirá sola a su hora (opensAt).
  const fromServer = (sheet: MatchSheetDto | null | undefined): sheet is MatchSheetDto =>
    !!sheet && sheet !== fromCopy && (sheet.canEdit || !!sheet.opensAt);

  function saveFiles() {
    if (filesSaved) return;
    filesSaved = true;
    void prepareFieldFiles();
  }

  /** Con el acta de la página y lo pendiente del acta interna: lo que llega del servidor renueva la copia que haya. */
  function track(sheet: ShallowRef<MatchSheetDto | null>, unsent: Readonly<Ref<boolean>>) {
    data = sheet;
    unsentWork = unsent;
    watch([sheet, unsent], ([current, pending]) => {
      if (!fromServer(current)) return;
      offlineSince.value = null;
      const kept = copy.value?.kept ?? false;
      if (kept || pending) {
        fresh(current, kept);
        saveFiles();
      } else if (copy.value) save(null);
    }, { immediate: true });
  }

  /** «Preparar para el campo»: la copia y los archivos de la app, aunque no quede nada por enviar. */
  async function prepare() {
    const sheet = data?.value;
    if (!fromServer(sheet) || preparing.value) return;
    preparing.value = true;
    prepareResult.value = null;
    try {
      const ready = fresh(sheet, true) && (await prepareFieldFiles());
      filesSaved ||= ready;
      // Sin la app guardada no se abre sin conexión: no se da por preparada (la copia sigue si queda algo por enviar).
      if (!ready && copy.value?.kept) save(unsentWork?.value ? { ...copy.value, kept: false } : null);
      prepareResult.value = ready ? 'ready' : 'failed';
    } catch {
      prepareResult.value = 'failed';
    } finally {
      preparing.value = false;
    }
  }

  /** «Quitar del móvil»: se borra la copia, salvo mientras quede algo sin enviar (entonces, al enviarse). */
  function forget() {
    prepareResult.value = null;
    if (!copy.value) return;
    save(unsentWork?.value ? { ...copy.value, kept: false } : null);
  }

  return { loadSheet, track, copy, offlineSince, openedWithCopy: readonly(openedWithCopy), preparing, prepareResult, prepare, forget };
}
