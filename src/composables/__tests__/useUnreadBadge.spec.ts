import { createPinia, setActivePinia } from 'pinia';
import { effectScope, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { badgedTitle, useUnreadBadge } from '@/composables/useUnreadBadge';
import { useAlertsStore } from '@/stores/alerts';
import { storeSession } from '@/test/factories';
import type { AlertDto, ClubAlertsDto } from '@/types/api';

const alert = (id: string): AlertDto => ({
  id,
  kind: 'MatchCallUp',
  title: `Aviso ${id}`,
  message: 'Tienes una convocatoria nueva',
  link: null,
  dueOn: null,
  createdAt: '2026-12-05T10:00:00Z',
  seen: false,
  read: false,
  resolved: false,
});

const bell = (ids: string[]): ClubAlertsDto => ({ unread: ids.length, alerts: ids.map(alert), stamp: ids.join('|') });

describe('título con los avisos sin leer', () => {
  it('sin avisos, el título tal cual', () => {
    expect(badgedTitle('Atilen', 0)).toBe('Atilen');
  });

  it('con avisos, el número delante entre paréntesis', () => {
    expect(badgedTitle('Atilen', 3)).toBe('(3) Atilen');
  });

  it('el número nuevo sustituye al anterior y, al leerlos, se va', () => {
    expect(badgedTitle('(3) Atilen', 5)).toBe('(5) Atilen');
    expect(badgedTitle('(99+) Atilen', 0)).toBe('Atilen');
  });

  it('más de 99, «99+»', () => {
    expect(badgedTitle('Atilen', 150)).toBe('(99+) Atilen');
  });
});

describe('número en la pestaña y en el icono de la app', () => {
  const setAppBadge = vi.fn(() => Promise.resolve());
  const clearAppBadge = vi.fn(() => Promise.resolve());
  let scope: ReturnType<typeof effectScope>;

  beforeEach(() => {
    setActivePinia(createPinia());
    document.title = 'Atilen';
    Object.assign(navigator, { setAppBadge, clearAppBadge });
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    Reflect.deleteProperty(navigator, 'setAppBadge');
    Reflect.deleteProperty(navigator, 'clearAppBadge');
    vi.clearAllMocks();
  });

  it('sigue a la campanita: sube con los nuevos y se va al verlos', async () => {
    storeSession();
    vi.spyOn(api.alerts, 'mine').mockResolvedValue(bell(['a', 'b']));
    vi.spyOn(api.alerts, 'seen').mockResolvedValue(bell([]));
    scope.run(useUnreadBadge);
    const alerts = useAlertsStore();

    await vi.waitFor(() => expect(document.title).toBe('(2) Atilen'));
    expect(setAppBadge).toHaveBeenLastCalledWith(2);

    await alerts.markSeen(['a', 'b']);
    await nextTick();

    expect(document.title).toBe('Atilen');
    expect(clearAppBadge).toHaveBeenCalled();
  });

  it('sin el icono de app en el navegador, solo el título', async () => {
    Reflect.deleteProperty(navigator, 'setAppBadge');
    Reflect.deleteProperty(navigator, 'clearAppBadge');
    storeSession();
    vi.spyOn(api.alerts, 'mine').mockResolvedValue(bell(['a']));

    scope.run(useUnreadBadge);

    await vi.waitFor(() => expect(document.title).toBe('(1) Atilen'));
  });
});
