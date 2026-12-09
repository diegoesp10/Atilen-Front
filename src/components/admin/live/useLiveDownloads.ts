import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import type { LiveDownloadsDto } from '@/types/api';
import { otherJobsOf, sheetCountsOf, sheetStateOf } from './liveDownloads';

interface LiveDownloadsOptions {
  /** La sesión del administrador ha caducado. */
  onUnauthorized: () => void;
  /** Tras cada respuesta buena (para ir al apartado del trabajo recién lanzado en cuanto se pinta). */
  onLoaded?: () => void;
}

/**
 * Los datos de «Descargas en directo» al día: se vuelven a pedir cada 2 s mientras algo está en marcha y cada 10 s si no,
 * nunca con la pestaña oculta, y el reloj de cada segundo para los tiempos y las cuentas atrás.
 */
export function useLiveDownloads(token: Ref<string>, { onUnauthorized, onLoaded }: LiveDownloadsOptions) {
  const data = ref<LiveDownloadsDto | null>(null);
  const error = ref<string | null>(null);
  const now = ref(Date.now());
  const busy = ref(false);
  let poll: ReturnType<typeof setTimeout> | null = null;
  let tick: ReturnType<typeof setInterval> | null = null;

  const football = computed(() => data.value?.football ?? null);
  const sheets = computed(() => data.value?.sheets ?? null);
  const sheetsActive = computed(() => !!sheets.value && sheets.value.pending + sheets.value.downloading > 0);
  const jobs = computed(() => data.value?.jobs ?? []);
  const sheetsJob = computed(() => jobs.value.find((j) => j.job.name === 'official-sheets')?.job ?? null);
  // Lo último que ha tocado la pasada de actas en segundo plano (también las que el árbitro aún no ha cerrado y las que
  // acaba de cerrar), que no pasan por la cola de abajo.
  const sheetsFeed = computed(() => jobs.value.find((j) => j.job.name === 'official-sheets')?.feed ?? []);
  const otherJobs = computed(() => otherJobsOf(jobs.value));
  const paused = computed(() => {
    const until = sheets.value?.pausedUntil;
    return until && new Date(until).getTime() > now.value ? until : null;
  });

  const sheetCounts = computed(() => (sheets.value ? sheetCountsOf(sheets.value) : null));
  const sheetTotal = computed(() => (sheetCounts.value ? Object.values(sheetCounts.value).reduce((a, b) => a + b, 0) : 0));
  const sheetFinished = computed(() => {
    const c = sheetCounts.value;
    return c ? c.done + c.provisional + c.missing + c.failed : 0;
  });
  const sheetState = computed(() => (sheets.value ? sheetStateOf(sheets.value, paused.value, now.value) : null));

  async function load() {
    try {
      data.value = await adminApi.liveDownloads(token.value);
      error.value = null;
      onLoaded?.();
    } catch (e) {
      if ((e as { status?: number }).status === 401 || (e as { status?: number }).status === 403) {
        onUnauthorized();
        return;
      }
      error.value = errorMessage(e);
    }
    schedule();
  }

  // Tras salir del panel no se programa nada más, aunque quede una respuesta en camino.
  let disposed = false;
  function schedule() {
    if (poll) clearTimeout(poll);
    if (disposed || document.hidden) return;
    const fast = football.value?.running || (sheetsActive.value && !paused.value) || jobs.value.some((j) => j.job.running);
    poll = setTimeout(() => void load(), fast ? 2_000 : 10_000);
  }

  function onVisibility() {
    if (!document.hidden) void load();
    else if (poll) clearTimeout(poll);
  }

  onMounted(() => {
    void load();
    tick = setInterval(() => { now.value = Date.now(); }, 1_000);
    document.addEventListener('visibilitychange', onVisibility);
  });
  onBeforeUnmount(() => {
    disposed = true;
    if (poll) clearTimeout(poll);
    if (tick) clearInterval(tick);
    document.removeEventListener('visibilitychange', onVisibility);
  });

  async function clearQueue(onlyFinished: boolean) {
    if (!onlyFinished) {
      const ok = await confirmDialog({
        title: 'Vaciar la cola de actas',
        message: `Se quitarán las ${sheets.value?.pending ?? 0} actas que faltan por descargar. Las ya guardadas no se tocan.`,
        confirmLabel: 'Vaciar cola',
        danger: true,
      });
      if (!ok) return;
    }
    busy.value = true;
    try {
      await adminApi.cancelSheetDownloads(token.value, onlyFinished);
      await load();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  return {
    data,
    error,
    now,
    busy,
    football,
    sheets,
    jobs,
    sheetsJob,
    sheetsFeed,
    otherJobs,
    paused,
    sheetCounts,
    sheetTotal,
    sheetFinished,
    sheetState,
    load,
    clearQueue,
  };
}
