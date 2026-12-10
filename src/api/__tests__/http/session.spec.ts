import { describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError, http, httpBlob, sessionCall } from '@/api/http';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { authResponse, fakeJwt, jsonResponse, storeSession } from '@/test/factories';
import { headersOf, setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: sesión caducada', () => {
  it('ante un 401 renueva la sesión y repite la petición una vez con el token nuevo', async () => {
    const { token } = storeSession();
    const fresh = fakeJwt({ sid: 'session-1', jti: 'nuevo' });
    const refresh = vi.spyOn(api.auth, 'refresh').mockResolvedValue(authResponse({ accessToken: fresh }));
    const fetch = stubFetch((_url, init) =>
      (init.headers as Record<string, string>).Authorization === `Bearer ${token}`
        ? jsonResponse({ status: 401, code: 'auth.session_expired' }, 401)
        : jsonResponse({ squads: 2 }),
    );

    await expect(http('/api/squads/mine')).resolves.toEqual({ squads: 2 });

    expect(refresh).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(headersOf(fetch, 1).Authorization).toBe(`Bearer ${fresh}`);
    expect(useAuthStore().token).toBe(fresh);
  });

  it('si la sesión ya no se renueva, la olvida y devuelve el 401', async () => {
    storeSession();
    vi.spyOn(api.auth, 'refresh').mockResolvedValue(null);
    stubFetch(() => jsonResponse({ status: 401, code: 'auth.session_expired' }, 401));

    const error = (await http('/api/squads/mine').catch((e: unknown) => e)) as ApiError;
    const auth = useAuthStore();

    expect(error.status).toBe(401);
    expect(auth.token).toBeNull();
    expect(auth.expired).toBe(true);
    expect(localStorage.getItem('tt.token')).toBeNull();
  });

  it('un 401 con otro código (contraseña mal escrita) no renueva, pero cierra esa sesión', async () => {
    storeSession();
    const refresh = vi.spyOn(api.auth, 'refresh');
    stubFetch(() => jsonResponse({ status: 401, code: 'auth.invalid_password' }, 401));

    await expect(http('/api/auth/password', { method: 'PUT', body: {} })).rejects.toBeInstanceOf(ApiError);

    expect(refresh).not.toHaveBeenCalled();
    expect(useAuthStore().token).toBeNull();
  });

  it('con el token ya caducado lo renueva antes de pedir nada', async () => {
    const { token } = storeSession({ untilMs: Date.now() - 1_000 });
    const fresh = fakeJwt({ jti: 'renovado' });
    vi.spyOn(api.auth, 'refresh').mockResolvedValue(authResponse({ accessToken: fresh }));
    const fetch = stubFetch();

    await http('/api/squads/mine');

    expect(fetch).toHaveBeenCalledOnce();
    expect(headersOf(fetch).Authorization).toBe(`Bearer ${fresh}`);
    expect(headersOf(fetch).Authorization).not.toBe(`Bearer ${token}`);
  });

  it('si no se puede renovar por falta de conexión, falla con el error de conexión sin pedir nada', async () => {
    storeSession({ untilMs: Date.now() - 1_000 });
    vi.spyOn(api.auth, 'refresh').mockRejectedValue(new ApiError(0, { title: 'Sin conexión' }));
    const fetch = stubFetch();

    const error = (await http('/api/squads/mine').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
    expect(useAuthStore().token).not.toBeNull();
  });

  it('el token caducado del administrador cierra su sesión', async () => {
    const admin = useAdminSessionStore();
    admin.session = { token: 'admin-token', userName: 'admin', expiresAt: new Date(Date.now() + 10_000).toISOString() };
    const fetch = stubFetch();

    const error = (await http('/api/admin/jobs', { token: 'admin-token' }).catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
    expect(admin.session).toBeNull();
  });
});

describe('sessionCall y httpBlob', () => {
  it('renovar sin sesión (204) da null; con ella, la sesión nueva', async () => {
    const session = authResponse();
    const fetch = stubFetch((url) => (url.endsWith('/refresh') ? new Response(null, { status: 204 }) : jsonResponse(session)));

    await expect(sessionCall('/api/auth/refresh')).resolves.toBeNull();
    await expect(sessionCall('/api/auth/logout', 'token-1')).resolves.toEqual(session);

    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(headersOf(fetch, 1).Authorization).toBe('Bearer token-1');
  });

  it('un error al renovar es un ApiError', async () => {
    stubFetch(() => jsonResponse({ title: 'Demasiadas peticiones' }, 429));

    await expect(sessionCall('/api/auth/refresh')).rejects.toMatchObject({ status: 429, message: 'Demasiadas peticiones' });
  });

  it('httpBlob pide el archivo con el token y un 401 cierra la sesión', async () => {
    const { token } = storeSession();
    const fetch = stubFetch((url) => (url.includes('ok') ? new Response(new Blob(['png'])) : new Response(null, { status: 401 })));

    const blob = await httpBlob('/api/players/p1/photo/ok');
    expect(await blob.text()).toBe('png');
    expect(headersOf(fetch).Authorization).toBe(`Bearer ${token}`);

    await expect(httpBlob('/api/players/p1/photo/gone')).rejects.toMatchObject({ status: 401 });
    expect(useAuthStore().token).toBeNull();
  });

  it('httpBlob trae el mensaje y el código del error de la API; sin JSON, solo el estado', async () => {
    storeSession();
    const tooSoon = 'Acabas de descargar tus datos. Puedes volver a hacerlo dentro de 4 minutos.';
    stubFetch((url) => (url.endsWith('/data') ? jsonResponse({ detail: tooSoon, code: 'privacy.export_too_soon' }, 409) : new Response('roto', { status: 502 })));

    await expect(httpBlob('/api/auth/data')).rejects.toMatchObject({ status: 409, message: tooSoon, code: 'privacy.export_too_soon' });
    await expect(httpBlob('/api/players/p1/photo/x')).rejects.toMatchObject({ status: 502, code: null });
  });
});
