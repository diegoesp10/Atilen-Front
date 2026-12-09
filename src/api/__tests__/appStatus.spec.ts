import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAppStatus, isUpdatingResponse, LIVE } from '@/api/appStatus';
import { jsonResponse } from '@/test/factories';

function stubFetch(respond: () => Response | Promise<Response>) {
  const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() => Promise.resolve(respond()));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('estado de la web: fetchAppStatus', () => {
  it('pregunta a la propia web, sin caché, y trae desde cuándo y cuánto tarda', async () => {
    const fetch = stubFetch(() => jsonResponse({ status: 'updating', since: '2026-12-09T10:00:00Z', retryAfterSeconds: 180 }));

    await expect(fetchAppStatus()).resolves.toEqual({ status: 'updating', since: '2026-12-09T10:00:00Z', retryAfterSeconds: 180 });
    expect(fetch.mock.calls[0]![0]).toBe('/app-status.json');
    expect(fetch.mock.calls[0]![1].cache).toBe('no-store');
  });

  it('sin detalle, actualizando igual; un tiempo raro no se cuenta', async () => {
    stubFetch(() => jsonResponse({ status: 'updating', since: 7, retryAfterSeconds: -5 }));

    await expect(fetchAppStatus()).resolves.toEqual({ status: 'updating', since: null, retryAfterSeconds: null });
  });

  it('en marcha: lo dice la web, o no tiene el fichero (404 o la página de la app, como el servidor de desarrollo)', async () => {
    stubFetch(() => jsonResponse({ status: 'live' }));
    await expect(fetchAppStatus()).resolves.toEqual(LIVE);

    stubFetch(() => new Response('no', { status: 404 }));
    await expect(fetchAppStatus()).resolves.toEqual(LIVE);

    stubFetch(() => new Response('<!doctype html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
    await expect(fetchAppStatus()).resolves.toEqual(LIVE);
  });

  it('sin conexión, con la web a medio cambiar o con una respuesta rota no se sabe (null)', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(fetchAppStatus()).resolves.toBeNull();

    stubFetch(() => new Response('Bad Gateway', { status: 502 }));
    await expect(fetchAppStatus()).resolves.toBeNull();

    stubFetch(() => new Response('{roto', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    await expect(fetchAppStatus()).resolves.toBeNull();
  });
});

describe('estado de la web: isUpdatingResponse', () => {
  it('solo el 503 con la marca de la web es «actualizando»; la API caída, no', () => {
    expect(isUpdatingResponse(new Response(null, { status: 503, headers: { 'X-Atilen-Status': 'updating' } }))).toBe(true);
    expect(isUpdatingResponse(new Response(null, { status: 503 }))).toBe(false);
    expect(isUpdatingResponse(new Response(null, { status: 502, headers: { 'X-Atilen-Status': 'updating' } }))).toBe(false);
  });
});
