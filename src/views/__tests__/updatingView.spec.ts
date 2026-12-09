import { enableAutoUnmount, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAppStatus, LIVE, type AppStatusDto } from '@/api/appStatus';
import { CHECK_EVERY_MS, reloadInto } from '@/components/status/updating';
import { UPDATING_PATH, UPDATING_ROUTE } from '@/router/updatingGuard';
import UpdatingView from '@/views/UpdatingView.vue';

// «Atilen se está actualizando» (09-12-2026): mientras se publica una versión nueva. No es la página de error: cuenta lo
// que falta, vuelve a preguntar sola y, al acabar, recarga en la página a la que se iba.

vi.mock('@/api/appStatus', async (original) => ({ ...(await original<typeof import('@/api/appStatus')>()), fetchAppStatus: vi.fn() }));
vi.mock('@/components/status/updating', async (original) => ({
  ...(await original<typeof import('@/components/status/updating')>()),
  reloadInto: vi.fn(),
}));

enableAutoUnmount(afterEach);

const NOW = Date.parse('2026-12-09T10:01:00Z');
// Empezó hace un minuto y se calcula que tarda cinco: faltan cuatro.
const updating: AppStatusDto = { status: 'updating', since: '2026-12-09T10:00:00Z', retryAfterSeconds: 300 };

async function open(query: Record<string, string> = { volver: '/plantillas/s1' }) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { render: () => null } },
      { path: UPDATING_PATH, name: UPDATING_ROUTE, component: UpdatingView },
    ],
  });
  await router.push({ path: UPDATING_PATH, query });
  const wrapper = mount(UpdatingView, { global: { plugins: [router] } });
  await vi.advanceTimersByTimeAsync(0);
  return wrapper;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'Date'] });
  vi.setSystemTime(NOW);
  vi.mocked(fetchAppStatus).mockReset();
  vi.mocked(reloadInto).mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('página «Actualizando»', () => {
  it('cuenta lo que falta en el tablero y en la cuenta atrás, y no es la página de error', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue(updating);

    const wrapper = await open();

    expect(wrapper.get('h1').text()).toBe('Atilen se está actualizando');
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Cambio en curso: unos 4 minutos');
    expect(wrapper.text()).toContain('+4');
    expect(wrapper.text()).toContain('Vuelve a intentarlo en 4:00');
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('20');
    expect(wrapper.text()).not.toContain('Error');

    await vi.advanceTimersByTimeAsync(5_000);
    expect(wrapper.text()).toContain('Vuelve a intentarlo en 3:55');
    expect(reloadInto).not.toHaveBeenCalled();
  });

  it('sin saber cuánto tarda, puntos en el tablero y la barra sin medida', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue({ status: 'updating', since: null, retryAfterSeconds: null });

    const wrapper = await open();

    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Cambio en curso');
    expect(wrapper.text()).toContain('Vuelve a intentarlo en unos minutos');
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBeUndefined();
  });

  it('«Probar ahora» vuelve a preguntar y, si sigue, lo dice', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue(updating);
    const wrapper = await open();

    await wrapper.findAll('button').find((b) => b.text().includes('Probar ahora'))!.trigger('click');
    await vi.advanceTimersByTimeAsync(0);

    expect(fetchAppStatus).toHaveBeenCalledTimes(2);
    expect(wrapper.get('[role="status"]').text()).toContain('Todavía no ha acabado');
  });

  it('vuelve a preguntar sola y, cuando acaba, recarga en la página a la que se iba', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValueOnce(updating).mockResolvedValue(LIVE);
    await open();
    expect(reloadInto).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);

    expect(reloadInto).toHaveBeenCalledWith('/plantillas/s1');
  });

  it('abierta sin estar actualizando, lleva al inicio', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue(LIVE);

    await open({});

    expect(reloadInto).toHaveBeenCalledWith('/');
  });
});
