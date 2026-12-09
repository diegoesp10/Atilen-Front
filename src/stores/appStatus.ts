import { computed, ref, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import { fetchAppStatus, LIVE, type AppStatusDto } from '@/api/appStatus';

/**
 * Estado global de la app: en marcha o publicando una versión nueva («actualizando»). Pasa a actualizando en cuanto una
 * respuesta lo dice (http.ts) y entonces todas las rutas llevan a la página «Actualizando» (router/updatingGuard.ts), que
 * vuelve a preguntar hasta que acaba. No es un error: la página de error es para cuando algo falla.
 */
export const useAppStatusStore = defineStore('appStatus', () => {
  const status = shallowRef<AppStatusDto>(LIVE);
  const updating = computed(() => status.value.status === 'updating');
  // Cuándo se preguntó por última vez (ms), para decirlo en la página.
  const checkedAt = ref<number | null>(null);
  let checking: Promise<boolean | null> | null = null;

  /** Una respuesta de la API dice que se está actualizando: se pasa al momento y se pide el detalle (cuánto tarda). */
  function markUpdating() {
    if (updating.value) return;
    status.value = { status: 'updating', since: null, retryAfterSeconds: null };
    void check();
  }

  /** Vuelve a preguntar. true: sigue actualizándose; false: ya está en marcha; null: no se ha podido saber. */
  function check(): Promise<boolean | null> {
    checking ??= fetchAppStatus()
      .then((current) => {
        checkedAt.value = Date.now();
        if (!current) return null;
        status.value = current;
        return current.status === 'updating';
      })
      .finally(() => {
        checking = null;
      });
    return checking;
  }

  return { status, updating, checkedAt, markUpdating, check };
});
