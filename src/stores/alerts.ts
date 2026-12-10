import { computed, ref, shallowRef, watch } from 'vue';
import { defineStore } from 'pinia';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import type { ClubAlertsDto } from '@/types/api';
import { useAuthStore } from './auth';

/**
 * Avisos de la campanita de cualquier cuenta (club, cuerpo técnico o jugador). Se cargan al entrar y cuando el latido de
 * la sesión (cada minuto, al cambiar de página y al volver a la pestaña) trae otra huella (checkStamp); las acciones que
 * los crean o resuelven (licencia, convocatorias de partido, ausencias a entrenamientos) llaman a load().
 */
export const useAlertsStore = defineStore('alerts', () => {
  const auth = useAuthStore();
  const data = shallowRef<ClubAlertsDto | null>(null);
  const loading = ref(false);
  // Por qué no ha llegado la última carga: la página «Avisos» lo dice y deja reintentar; la campanita sigue como estaba.
  const error = ref<string | null>(null);

  const alerts = computed(() => data.value?.alerts ?? []);
  // Ya se han leído alguna vez: sin esto, «sin avisos» y «aún no han llegado» se confunden.
  const loaded = computed(() => data.value !== null);
  const unread = computed(() => data.value?.unread ?? 0);
  // Lo nuevo, lo único que enseña la campanita; lo visto o resuelto queda solo en la página «Avisos».
  const fresh = computed(() => alerts.value.filter((a) => !a.seen && !a.resolved));

  async function load() {
    if (!auth.isAuthenticated) return;
    loading.value = true;
    try {
      data.value = await api.alerts.mine();
      error.value = null;
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      loading.value = false;
    }
  }

  async function markRead(alertId: string) {
    data.value = await api.alerts.read(alertId);
  }

  async function markAllRead() {
    data.value = await api.alerts.readAll();
  }

  /** Los nuevos que se acaban de enseñar al abrir la campanita: el número se va al momento, sin esperar al servidor. */
  async function markSeen(alertIds: string[]) {
    if (alertIds.length === 0 || !data.value) return;
    const ids = new Set(alertIds);
    data.value = {
      ...data.value,
      unread: Math.max(0, data.value.unread - alertIds.length),
      alerts: data.value.alerts.map((a) => (ids.has(a.id) ? { ...a, seen: true } : a)),
    };
    try {
      data.value = await api.alerts.seen(alertIds);
    } catch {
      // Si no llega, siguen sin ver en el servidor y vuelven a contar en la próxima carga.
    }
  }

  /** La huella que trae el latido de la sesión: si no es la de los avisos que se tienen, se vuelven a pedir. */
  function checkStamp(stamp: string | undefined) {
    if (!stamp || !auth.isAuthenticated || loading.value || data.value?.stamp === stamp) return;
    void load();
  }

  watch(() => auth.isAuthenticated, (signedIn) => {
    if (!signedIn) {
      data.value = null;
      return;
    }
    void load();
  }, { immediate: true });

  return { alerts, fresh, unread, loaded, loading, error, load, markRead, markAllRead, markSeen, checkStamp };
});
