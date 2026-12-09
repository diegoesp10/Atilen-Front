import { describe, expect, it, vi } from 'vitest';
import { ApiError, http, httpBlob, isUpdatingError, sessionCall } from '@/api/http';
import { useAppStatusStore } from '@/stores/appStatus';
import { useAuthStore } from '@/stores/auth';
import { jsonResponse, storeSession } from '@/test/factories';
import { setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: publicando una versión nueva', () => {
  const updatingResponse = () =>
    new Response('{"status":503,"code":"app.updating"}', { status: 503, headers: { 'Content-Type': 'application/json', 'X-Atilen-Status': 'updating' } });

  it('el 503 marcado de la web pasa la app a «actualizando» y falla con su código, sin tocar la sesión', async () => {
    const { token } = storeSession();
    stubFetch((url) =>
      url.endsWith('/app-status.json') ? jsonResponse({ status: 'updating', since: '2026-12-09T10:00:00Z', retryAfterSeconds: 120 }) : updatingResponse(),
    );

    const error = await http('/api/squads/mine').catch((e: unknown) => e);

    expect(isUpdatingError(error)).toBe(true);
    expect((error as ApiError).status).toBe(503);
    expect(useAppStatusStore().updating).toBe(true);
    expect(useAuthStore().token).toBe(token);
    await vi.waitFor(() => expect(useAppStatusStore().status.retryAfterSeconds).toBe(120));
  });

  it('un 503 sin la marca (la API caída) sigue siendo un fallo del servidor', async () => {
    stubFetch(() => jsonResponse({ title: 'Service Unavailable' }, 503));

    const error = await http('/api/seasons').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(isUpdatingError(error)).toBe(false);
    expect(useAppStatusStore().updating).toBe(false);
  });

  it('también lo reconocen los archivos con sesión y la renovación de la sesión', async () => {
    stubFetch((url) => (url.endsWith('/app-status.json') ? jsonResponse({ status: 'updating' }) : updatingResponse()));

    await expect(httpBlob('/api/files/escudo.png')).rejects.toSatisfy(isUpdatingError);
    await expect(sessionCall('/api/auth/refresh')).rejects.toSatisfy(isUpdatingError);
  });
});
