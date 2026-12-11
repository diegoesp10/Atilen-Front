import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTimeReached } from '@/composables/useTimeReached';

const NOW = new Date('2026-12-13T16:00:00Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

function reachedAt(at: string | null) {
  const value = ref(at);
  const scope = effectScope();
  const reached = scope.run(() => useTimeReached(value))!;
  return { value, reached, scope };
}

describe('useTimeReached', () => {
  it('cambia sola justo a la hora, sin recargar', () => {
    const { reached } = reachedAt('2026-12-13T16:30:00Z');

    expect(reached.value).toBe(false);
    vi.advanceTimersByTime(30 * 60_000 - 1);
    expect(reached.value).toBe(false);
    vi.advanceTimersByTime(1);
    expect(reached.value).toBe(true);
  });

  it('una hora ya pasada cuenta desde el principio; sin hora, nunca', () => {
    expect(reachedAt('2026-12-13T15:00:00Z').reached.value).toBe(true);
    expect(reachedAt(null).reached.value).toBe(false);
    expect(reachedAt('no es una hora').reached.value).toBe(false);
  });

  it('sigue a la hora si cambia (el partido se aplaza o se adelanta)', async () => {
    const { value, reached } = reachedAt('2026-12-13T16:30:00Z');

    value.value = '2026-12-14T16:30:00Z';
    await nextTick();
    vi.advanceTimersByTime(60 * 60_000);
    expect(reached.value).toBe(false);

    value.value = '2026-12-13T15:00:00Z';
    await nextTick();
    expect(reached.value).toBe(true);
  });

  it('una hora muy lejana no desborda el temporizador y al dejar la página no queda nada pendiente', () => {
    const { reached, scope } = reachedAt('2027-02-13T16:00:00Z');

    vi.advanceTimersByTime(2 ** 31 - 1);
    expect(reached.value).toBe(false);
    vi.advanceTimersByTime(62 * 24 * 3600_000 - (2 ** 31 - 1));
    expect(reached.value).toBe(true);

    const later = reachedAt('2026-12-13T17:00:00Z');
    later.scope.stop();
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});
