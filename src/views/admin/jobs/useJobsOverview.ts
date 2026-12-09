import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import { pauseText } from '@/components/admin/jobs';
import { useAdminSessionStore, type AdminSession } from '@/stores/adminSession';
import type { JobDto, JobsOverviewDto } from '@/types/api';
import { ingesterNotice, pendingRunsOf } from './jobsView';

const RUNNING_EVERY_MS = 4_000;
const IDLE_EVERY_MS = 30_000;

interface JobsOverviewOptions {
  session: Ref<AdminSession | null>;
  /** La sesión del administrador ha caducado. */
  onExpired: () => void;
  /** Lo recién lanzado se sigue en «Descargas en directo», en su apartado. */
  onWatchLive: (job: string) => void;
}

/**
 * «Trabajos y scrapeos» al día: los trabajos, las webs externas, las ejecuciones y las llamadas, que se vuelven a pedir
 * cada 4 s con algo en marcha y cada 30 s si no (nunca con la pestaña oculta), lanzar un trabajo a mano y marcar como
 * vistos los errores pendientes.
 */
export function useJobsOverview({ session, onExpired, onWatchLive }: JobsOverviewOptions) {
  const admin = useAdminSessionStore();

  const data = ref<JobsOverviewDto | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const provider = ref<string | null>(null);
  const launching = ref<string | null>(null);
  const launchMessage = ref<string | null>(null);
  const markingAll = ref(false);
  let timer: ReturnType<typeof setTimeout> | null = null;

  const anyRunning = computed(() => data.value?.jobs.some((j) => j.running) ?? false);
  const jobTitles = computed(() => new Map((data.value?.jobs ?? []).map((j) => [j.name, j.title])));
  const runsById = computed(() => new Map((data.value?.runs ?? []).map((r) => [r.id, r])));
  const pendingRuns = computed(() => pendingRunsOf(data.value));
  const ingester = computed(() => ingesterNotice(data.value));

  async function load(silent = false) {
    if (!session.value) return;
    if (!silent) loading.value = true;
    try {
      data.value = await adminApi.jobs(session.value.token, provider.value, silent);
      error.value = null;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        onExpired();
        return;
      }
      error.value = errorMessage(e);
    } finally {
      loading.value = false;
      schedule();
    }
  }

  function schedule() {
    stopPolling();
    if (!session.value || document.hidden) return;
    timer = setTimeout(() => void load(true), anyRunning.value ? RUNNING_EVERY_MS : IDLE_EVERY_MS);
  }

  function stopPolling() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  /** Al cerrar la sesión: sin más preguntas ni datos a la vista. */
  function reset() {
    stopPolling();
    data.value = null;
  }

  // Recargas sueltas (justo después de lanzar un trabajo): se cancelan al salir de la página.
  const pending = new Set<ReturnType<typeof setTimeout>>();
  function later(run: () => void, ms: number) {
    const id = setTimeout(() => { pending.delete(id); run(); }, ms);
    pending.add(id);
  }

  function onVisibilityChange() {
    if (document.hidden) stopPolling();
    else void load(true);
  }

  async function launch(job: JobDto) {
    if (!session.value) return;
    launching.value = job.name;
    launchMessage.value = null;
    try {
      const launched = await adminApi.run(session.value.token, job.name);
      // Con la federación en pausa queda pedido: empieza solo al acabar la pausa, sin saltársela.
      launchMessage.value = launched.pause
        ? `«${job.title}» pedido. ${pauseText(launched)}: empieza solo entonces.`
        : `«${job.title}» lanzado. Aquí lo ves en directo.`;
      onWatchLive(job.name);
      // El trabajo arranca en segundo plano: un instante después ya figura en marcha.
      later(() => void load(true), 1_000);
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      launching.value = null;
    }
  }

  const reload = () => load(true);

  async function markAllSeen() {
    if (!session.value || !pendingRuns.value.length) return;
    markingAll.value = true;
    try {
      await adminApi.reviewRuns(session.value.token, pendingRuns.value.slice(0, 200).map((r) => r.id), 'seen');
      await load(true);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        onExpired();
        return;
      }
      error.value = errorMessage(e);
    } finally {
      markingAll.value = false;
    }
  }

  function onSyncLaunched(message: string) {
    launchMessage.value = message;
    onWatchLive('football-data');
    later(() => void load(true), 1_000);
  }

  watch(provider, () => void load());

  // «Actualizar» del menú «Administrador» de la cabecera.
  watch(() => admin.refreshRequests, () => void load());

  onMounted(() => {
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (session.value) void load();
  });

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    stopPolling();
    for (const id of pending) clearTimeout(id);
    pending.clear();
  });

  return {
    data,
    loading,
    error,
    provider,
    launching,
    launchMessage,
    markingAll,
    jobTitles,
    runsById,
    pendingRuns,
    ingester,
    load,
    reset,
    launch,
    reload,
    markAllSeen,
    onSyncLaunched,
  };
}
