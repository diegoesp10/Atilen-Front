import { describe, expect, it, vi } from 'vitest';
import { apiBaseUrl, clearHttpCache, http, prefetch, revalidated, staleReads } from '@/api/http';
import { useSeasonStore } from '@/stores/season';
import { jsonResponse } from '@/test/factories';
import { deferred, setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: lecturas compartidas y caché', () => {
  it('dos lecturas iguales a la vez comparten una sola petición', async () => {
    const pending = deferred<Response>();
    const fetch = stubFetch(() => pending.promise);

    const first = http('/api/squads/s1');
    const second = http('/api/squads/s1');
    pending.resolve(jsonResponse({ id: 's1' }));

    await expect(Promise.all([first, second])).resolves.toEqual([{ id: 's1' }, { id: 's1' }]);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('sin cacheMs, cada lectura terminada se vuelve a pedir', async () => {
    const fetch = stubFetch();

    await http('/api/squads/s1');
    await http('/api/squads/s1');

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('con cacheMs reutiliza la respuesta mientras dura y la vuelve a pedir después', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let n = 0;
    const fetch = stubFetch(() => jsonResponse({ n: ++n }));

    await expect(http('/api/trainings/catalog', { cacheMs: 60_000 })).resolves.toEqual({ n: 1 });
    vi.advanceTimersByTime(59_000);
    await expect(http('/api/trainings/catalog', { cacheMs: 60_000 })).resolves.toEqual({ n: 1 });
    vi.advanceTimersByTime(2_000);
    await expect(http('/api/trainings/catalog', { cacheMs: 60_000 })).resolves.toEqual({ n: 2 });

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('la caché es por temporada', async () => {
    const fetch = stubFetch();
    const season = useSeasonStore();

    await http('/api/squads/s1/stats', { cacheMs: 60_000 });
    season.selectedId = 'season-2025';
    await http('/api/squads/s1/stats', { cacheMs: 60_000 });

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('guardar algo vacía la caché salvo las listas de referencia', async () => {
    const fetch = stubFetch();

    await http('/api/squads/s1/stats', { cacheMs: 60_000 });
    await http('/api/squads/injury-types', { cacheMs: 60_000, reference: true });
    await http('/api/squads/s1/injuries', { method: 'POST', body: {} });
    await http('/api/squads/s1/stats', { cacheMs: 60_000 });
    await http('/api/squads/injury-types', { cacheMs: 60_000, reference: true });

    const reads = fetch.mock.calls.map(([url]) => String(url).replace(apiBaseUrl, ''));
    expect(reads).toEqual(['/api/squads/s1/stats', '/api/squads/injury-types', '/api/squads/s1/injuries', '/api/squads/s1/stats']);
  });

  it('las escrituras con keepCache (el latido) no vacían la caché', async () => {
    const fetch = stubFetch();

    await http('/api/squads/s1/stats', { cacheMs: 60_000 });
    await http('/api/presence', { method: 'POST', body: {}, keepCache: true });
    await http('/api/squads/s1/stats', { cacheMs: 60_000 });

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('una lectura en vuelo al guardar no se reutiliza para las lecturas de después', async () => {
    const slow = deferred<Response>();
    let reads = 0;
    const fetch = stubFetch((url) => (url.endsWith('/stats') && ++reads === 1 ? slow.promise : jsonResponse({ fresh: true })));

    const before = http('/api/squads/s1/stats');
    await http('/api/squads/s1/injuries', { method: 'POST', body: {} });
    const after = http('/api/squads/s1/stats');
    slow.resolve(jsonResponse({ fresh: false }));

    await expect(before).resolves.toEqual({ fresh: false });
    await expect(after).resolves.toEqual({ fresh: true });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('con staleMs devuelve al momento lo anterior y lo vuelve a pedir por detrás', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let n = 0;
    const fetch = stubFetch(() => jsonResponse({ n: ++n }));

    await expect(http('/api/squads/s1', { staleMs: 300_000 })).resolves.toEqual({ n: 1 });
    vi.advanceTimersByTime(10_000);
    const before = staleReads();
    await expect(http('/api/squads/s1', { staleMs: 300_000 })).resolves.toEqual({ n: 1 });
    expect(staleReads()).toBe(before + 1);

    await revalidated();
    await expect(http('/api/squads/s1', { staleMs: 300_000 })).resolves.toEqual({ n: 2 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('clearHttpCache olvida todo lo guardado', async () => {
    const fetch = stubFetch();

    await http('/api/seasons', { cacheMs: 60_000, reference: true });
    clearHttpCache();
    await http('/api/seasons', { cacheMs: 60_000, reference: true });

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('prefetch adelanta una lectura y la primera lectura igual se queda con su respuesta', async () => {
    const fetch = stubFetch(() => jsonResponse({ id: 's1' }));

    prefetch('/api/squads/s1');
    await expect(http('/api/squads/s1')).resolves.toEqual({ id: 's1' });

    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]![1].headers).toMatchObject({ Accept: 'application/json' });
  });
});
