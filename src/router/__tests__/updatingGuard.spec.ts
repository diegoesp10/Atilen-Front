import { getActivePinia } from 'pinia';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it, vi } from 'vitest';
import { installUpdatingGuard, UPDATING_PATH, UPDATING_ROUTE } from '@/router/updatingGuard';
import { useAppStatusStore } from '@/stores/appStatus';

const Empty = defineComponent({ render: () => null });

function setup() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Empty },
      { path: '/plantillas/:id', name: 'squad', component: Empty },
      { path: '/error/servidor', name: 'server-error', component: Empty, meta: { error: true } },
      { path: UPDATING_PATH, name: UPDATING_ROUTE, component: Empty, meta: { bare: true } },
    ],
  });
  installUpdatingGuard(router, getActivePinia()!);
  const status = useAppStatusStore();
  const startUpdating = () => {
    status.status = { status: 'updating', since: null, retryAfterSeconds: null };
  };
  return { router, startUpdating };
}

describe('rutas mientras se publica una versión nueva', () => {
  it('en marcha no cambia nada; al empezar, la página abierta pasa a «Actualizando» recordando dónde estaba', async () => {
    const { router, startUpdating } = setup();
    await router.push('/plantillas/s1?tab=partidos');
    expect(router.currentRoute.value.name).toBe('squad');

    startUpdating();

    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(UPDATING_ROUTE));
    expect(router.currentRoute.value.query).toEqual({ volver: '/plantillas/s1?tab=partidos' });
  });

  it('mientras dura, cualquier ruta lleva allí sin dejar rastro en el historial; desde el inicio, sin «volver»', async () => {
    const { router, startUpdating } = setup();
    startUpdating();

    await router.push('/plantillas/s2');
    expect(router.currentRoute.value.name).toBe(UPDATING_ROUTE);
    expect(router.currentRoute.value.query).toEqual({ volver: '/plantillas/s2' });

    await router.push('/');
    expect(router.currentRoute.value.query).toEqual({});
  });

  it('desde la página de error vuelve a la página que falló, no a la del error', async () => {
    const { router, startUpdating } = setup();
    await router.push('/error/servidor?status=0&from=/plantillas/s1');

    startUpdating();

    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(UPDATING_ROUTE));
    expect(router.currentRoute.value.query).toEqual({ volver: '/plantillas/s1' });
  });
});
