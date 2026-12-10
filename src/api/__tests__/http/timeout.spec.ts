import { describe, expect, it, vi } from 'vitest';
import { ApiError, http } from '@/api/http';
import { useLoadingStore } from '@/stores/loading';
import { jsonResponse } from '@/test/factories';
import { setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: tiempo máximo', () => {
  /** AbortSignal.timeout a mano: el test decide cuándo vence, y fetch se corta como en el navegador. */
  function controlTimeout() {
    const controllers: AbortController[] = [];
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const controller = new AbortController();
      controllers.push(controller);
      return controller.signal;
    });
    const expire = () => controllers.forEach((c) => c.abort(new DOMException('signal timed out', 'TimeoutError')));
    return { timeout, expire };
  }

  /** fetch que no contesta nunca, salvo que su señal lo corte. */
  function hangingFetch() {
    return stubFetch((_url, init) => new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal!.reason as DOMException), { once: true });
    }));
  }

  it('una lectura sale con una señal de 20 s', async () => {
    const { timeout } = controlTimeout();
    const fetch = stubFetch();

    await http('/api/seasons');

    expect(timeout).toHaveBeenCalledWith(20_000);
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it('las escrituras no se cortan: podrían haberse hecho igual en la API', async () => {
    const { timeout } = controlTimeout();
    const fetch = stubFetch();

    await http('/api/squads/s1/players', { method: 'POST', body: {} });

    expect(timeout).not.toHaveBeenCalled();
    expect(fetch.mock.calls[0][1].signal).toBeUndefined();
  });

  it('si no contesta a tiempo, un ApiError 0 que lo explica (distinto para el vídeo) y la barra de carga se apaga', async () => {
    const { expire } = controlTimeout();
    const fetch = hangingFetch();
    const loading = useLoadingStore();

    const reading = http('/api/seasons').catch((e: unknown) => e);
    const media = http('/media/clubs/me/storage').catch((e: unknown) => e);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(loading.active).toBe(true);
    expire();
    const apiError = (await reading) as ApiError;
    const mediaError = (await media) as ApiError;

    expect(apiError).toBeInstanceOf(ApiError);
    expect(apiError.status).toBe(0);
    expect(apiError.message).toMatch(/Atilen está tardando demasiado en responder/);
    expect(mediaError.message).toMatch(/servicio de vídeo está tardando demasiado/);
    expect(loading.active).toBe(false);
  });

  it('una lectura cortada no se queda compartida: la siguiente sale de nuevo', async () => {
    const { expire } = controlTimeout();
    const hanging = hangingFetch();

    const first = http('/api/seasons').catch((e: unknown) => e);
    await vi.waitFor(() => expect(hanging).toHaveBeenCalledOnce());
    expire();
    await first;
    const fetch = stubFetch(() => jsonResponse({ ok: true }));

    await expect(http('/api/seasons')).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledOnce();
  });
});
