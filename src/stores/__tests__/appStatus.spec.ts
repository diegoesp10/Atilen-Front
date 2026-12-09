import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAppStatus, LIVE } from '@/api/appStatus';
import { useAppStatusStore } from '@/stores/appStatus';

vi.mock('@/api/appStatus', async (original) => ({ ...(await original<typeof import('@/api/appStatus')>()), fetchAppStatus: vi.fn() }));

const updating = { status: 'updating', since: '2026-12-09T10:00:00Z', retryAfterSeconds: 120 } as const;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.mocked(fetchAppStatus).mockReset();
});

describe('estado global de la app', () => {
  it('empieza en marcha', () => {
    const status = useAppStatusStore();

    expect(status.updating).toBe(false);
    expect(status.status).toEqual(LIVE);
  });

  it('una respuesta «actualizando» la pasa al momento y pide el detalle una sola vez', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue(updating);
    const status = useAppStatusStore();

    status.markUpdating();
    status.markUpdating();

    expect(status.updating).toBe(true);
    await vi.waitFor(() => expect(status.status).toEqual(updating));
    expect(fetchAppStatus).toHaveBeenCalledOnce();
    expect(status.checkedAt).not.toBeNull();
  });

  it('volver a preguntar dice si sigue (true), si ya acabó (false) o si no se sabe (null), y entonces no cambia', async () => {
    const status = useAppStatusStore();

    vi.mocked(fetchAppStatus).mockResolvedValueOnce(updating);
    await expect(status.check()).resolves.toBe(true);
    expect(status.updating).toBe(true);

    vi.mocked(fetchAppStatus).mockResolvedValueOnce(null);
    await expect(status.check()).resolves.toBeNull();
    expect(status.updating).toBe(true);

    vi.mocked(fetchAppStatus).mockResolvedValueOnce(LIVE);
    await expect(status.check()).resolves.toBe(false);
    expect(status.updating).toBe(false);
  });

  it('dos preguntas a la vez comparten la misma petición', async () => {
    vi.mocked(fetchAppStatus).mockResolvedValue(LIVE);
    const status = useAppStatusStore();

    await Promise.all([status.check(), status.check()]);

    expect(fetchAppStatus).toHaveBeenCalledOnce();
  });
});
