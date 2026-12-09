import { describe, expect, it } from 'vitest';
import { apiBaseUrl, http, mediaBaseUrl } from '@/api/http';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useSeasonStore } from '@/stores/season';
import { jsonResponse, storeSession } from '@/test/factories';
import { headersOf, setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: la petición que sale', () => {
  it('pide al origen de la API con Accept JSON, sin token ni temporada si no hay sesión', async () => {
    const fetch = stubFetch(() => jsonResponse({ ok: true }));

    await expect(http('/api/seasons')).resolves.toEqual({ ok: true });

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${apiBaseUrl}/api/seasons`);
    expect(init.method).toBe('GET');
    expect(init.credentials).toBe('same-origin');
    expect(headersOf(fetch)).toEqual({ Accept: 'application/json' });
  });

  it('lleva el token de la sesión y la temporada elegida', async () => {
    const { token } = storeSession();
    useSeasonStore().selectedId = 'season-2025';
    const fetch = stubFetch();

    await http('/api/squads/mine');

    expect(headersOf(fetch)).toMatchObject({ Authorization: `Bearer ${token}`, 'X-Season': 'season-2025' });
  });

  it('las lecturas públicas (anonymous) no llevan token aunque haya sesión', async () => {
    storeSession();
    const fetch = stubFetch();

    await http('/api/referees/categories', { anonymous: true });

    expect(headersOf(fetch).Authorization).toBeUndefined();
  });

  it('un token propio (administración) sustituye al de la sesión', async () => {
    storeSession();
    const fetch = stubFetch();

    await http('/api/admin/jobs', { token: 'admin-token' });

    expect(headersOf(fetch).Authorization).toBe('Bearer admin-token');
  });

  it('sin cuenta abierta, la sesión del administrador sirve para leer', async () => {
    useAdminSessionStore().session = { token: 'admin-token', userName: 'admin', expiresAt: new Date(Date.now() + 3_600_000).toISOString() };
    const fetch = stubFetch();

    await http('/api/squads/abc');

    expect(headersOf(fetch).Authorization).toBe('Bearer admin-token');
  });

  it('manda los objetos como JSON', async () => {
    const fetch = stubFetch();

    await http('/api/squads', { method: 'POST', body: { name: 'Primer equipo' } });

    const [, init] = fetch.mock.calls[0]!;
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"Primer equipo"}');
    expect(headersOf(fetch)['Content-Type']).toBe('application/json');
  });

  it('manda los FormData tal cual, sin Content-Type (el navegador pone el multipart)', async () => {
    const fetch = stubFetch();
    const body = new FormData();
    body.append('part', 'Full');

    await http('/api/players/me/photo', { method: 'POST', body });

    expect(fetch.mock.calls[0]![1].body).toBe(body);
    expect(headersOf(fetch)['Content-Type']).toBeUndefined();
  });

  it('lo de /media va al servicio de vídeo y lo de /api/auth lleva la cookie', async () => {
    const fetch = stubFetch();

    await http('/media/squads/s1/video-space');
    await http('/api/auth/login', { method: 'POST', body: {} });

    expect(fetch.mock.calls[0]![0]).toBe(`${mediaBaseUrl}/media/squads/s1/video-space`);
    expect(fetch.mock.calls[1]![1].credentials).toBe('include');
  });

  it('una respuesta vacía (204) se lee como null', async () => {
    stubFetch(() => new Response(null, { status: 204 }));

    await expect(http('/api/alerts/x/read', { method: 'POST' })).resolves.toBeNull();
  });
});
