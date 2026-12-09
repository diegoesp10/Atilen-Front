import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, vi } from 'vitest';
import { clearHttpCache } from '@/api/http';
import { jsonResponse } from '@/test/factories';

/** fetch de mentira: cada llamada responde lo que diga `respond` (por defecto, {} con 200). */
export function stubFetch(respond: (url: string, init: RequestInit) => Response | Promise<Response> = () => jsonResponse({})) {
  const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>((input, init) => Promise.resolve(respond(String(input), init)));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

export const headersOf = (fetch: ReturnType<typeof stubFetch>, call = 0) => (fetch.mock.calls[call]?.[1].headers ?? {}) as Record<string, string>;

/** Una promesa que el test resuelve cuando quiere (una respuesta que tarda). */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

/** Cada test empieza con su Pinia y la caché de lecturas vacía, y vuelve a los relojes de verdad al acabar. */
export function setupHttpTests() {
  beforeEach(() => {
    setActivePinia(createPinia());
    clearHttpCache();
  });

  afterEach(() => {
    vi.useRealTimers();
  });
}
