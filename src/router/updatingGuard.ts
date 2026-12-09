import { watch } from 'vue';
import type { Pinia } from 'pinia';
import type { RouteLocationNormalized, Router } from 'vue-router';
import { useAppStatusStore } from '@/stores/appStatus';

export const UPDATING_ROUTE = 'updating';
export const UPDATING_PATH = '/actualizando';

/** La página «Actualizando», recordando a dónde se iba para volver allí cuando acabe. */
export function updatingRoute(returnTo: string) {
  return { name: UPDATING_ROUTE, query: returnTo === '/' ? {} : { volver: returnTo } };
}

/** A dónde se iba: desde una página de error, la que falló (su `?from=`), no la del error. */
function intendedPath(route: RouteLocationNormalized): string {
  const from = route.query.from;
  return route.meta.error && typeof from === 'string' && from.startsWith('/') ? from : route.fullPath;
}

/**
 * Mientras se publica una versión nueva, toda navegación lleva a «Actualizando», y si se pasa a actualizando con una
 * página abierta, se va allí al momento. La vuelta la hace la propia página, recargando para estrenar la versión nueva.
 */
export function installUpdatingGuard(router: Router, pinia: Pinia) {
  const status = useAppStatusStore(pinia);

  router.beforeEach((to) => {
    if (!status.updating || to.name === UPDATING_ROUTE) return true;
    return { ...updatingRoute(intendedPath(to)), replace: true };
  });

  // Si pasa antes de que acabe la primera navegación, se espera a ella: cambiarla a medias perdería a dónde se iba.
  watch(
    () => status.updating,
    async (updating) => {
      if (!updating) return;
      await router.isReady();
      const current = router.currentRoute.value;
      if (status.updating && current.name !== UPDATING_ROUTE) void router.replace(updatingRoute(intendedPath(current)));
    },
  );
}
