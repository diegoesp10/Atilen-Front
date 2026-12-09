import { describe, expect, it, vi } from 'vitest';
import { ApiError, http } from '@/api/http';
import { useLoadingStore } from '@/stores/loading';
import { jsonResponse } from '@/test/factories';
import { LOADER_MIN_MS } from '@/utils/loaderTiming';
import { deferred, setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: barra de carga', () => {
  it('cada petición enciende la barra con su descripción mientras dura', async () => {
    const pending = deferred<Response>();
    stubFetch(() => pending.promise);
    const loading = useLoadingStore();

    const request = http('/api/auth/login', { method: 'POST', body: {} });
    await vi.waitFor(() => expect(loading.current).toBe('Entrando'));
    pending.resolve(jsonResponse({}));
    await request;

    expect(loading.active).toBe(false);
  });

  it('las silenciosas (sondeos) no la encienden', async () => {
    const pending = deferred<Response>();
    stubFetch(() => pending.promise);
    const loading = useLoadingStore();

    const request = http('/api/alerts', { silent: true });
    await Promise.resolve();

    expect(loading.pending).toBe(0);
    pending.resolve(jsonResponse({}));
    await request;
  });
});

describe('http: el mínimo del indicador de carga de la página', () => {
  /** Un indicador de carga (LoadingState) pintado ahora mismo. */
  function paintedPlaceholder() {
    const loading = useLoadingStore();
    loading.placeholderPainted(loading.addPlaceholder(), performance.now());
  }

  it('una lectura que llega antes de que el indicador lleve el mínimo a la vista espera lo que falta', async () => {
    vi.useFakeTimers();
    stubFetch(() => jsonResponse({ ok: true }));
    paintedPlaceholder();

    let arrived = false;
    const reading = http('/api/seasons').then((data) => {
      arrived = true;
      return data;
    });
    await vi.advanceTimersByTimeAsync(LOADER_MIN_MS - 60);
    expect(arrived).toBe(false);
    await vi.advanceTimersByTimeAsync(60);

    await expect(reading).resolves.toEqual({ ok: true });
  });

  it('también si falla: el aviso no sustituye al indicador antes de tiempo', async () => {
    vi.useFakeTimers();
    stubFetch(() => jsonResponse({ title: 'No encontrado' }, 404));
    paintedPlaceholder();

    let failed = false;
    const reading = http('/api/teams/x').catch((e: unknown) => {
      failed = true;
      return e;
    });
    await vi.advanceTimersByTimeAsync(LOADER_MIN_MS - 60);
    expect(failed).toBe(false);
    await vi.advanceTimersByTimeAsync(60);

    expect(await reading).toBeInstanceOf(ApiError);
  });

  it('los sondeos, las escrituras y las lecturas sin indicador pintado no esperan', async () => {
    stubFetch(() => jsonResponse({ ok: true }));
    const loading = useLoadingStore();
    // Sin pintar todavía (la respuesta llega en el mismo fotograma): nada.
    const unpainted = loading.addPlaceholder();
    await expect(http('/api/seasons')).resolves.toEqual({ ok: true });
    loading.removePlaceholder(unpainted);

    vi.useFakeTimers();
    paintedPlaceholder();
    await expect(http('/api/alerts', { silent: true })).resolves.toEqual({ ok: true });
    await expect(http('/api/push/test', { method: 'POST', body: {} })).resolves.toEqual({ ok: true });
  });
});
