import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoaderGate, type LoaderGateOptions } from '@/composables/useLoaderGate';

function gate(options?: LoaderGateOptions) {
  const loading = ref(false);
  const scope = effectScope();
  const visible = scope.run(() => useLoaderGate(() => loading.value, options))!;
  return { loading, visible, scope };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLoaderGate', () => {
  it('sale en el momento y no se va antes del mínimo aunque la carga acabe enseguida', async () => {
    const { loading, visible } = gate({ minMs: 500 });

    loading.value = true;
    await nextTick();
    expect(visible.value).toBe(true);

    vi.advanceTimersByTime(50);
    loading.value = false;
    await nextTick();
    expect(visible.value).toBe(true);

    vi.advanceTimersByTime(449);
    expect(visible.value).toBe(true);
    vi.advanceTimersByTime(1);
    expect(visible.value).toBe(false);
  });

  it('si la carga dura más que el mínimo, se va en cuanto acaba', async () => {
    const { loading, visible } = gate({ minMs: 500 });

    loading.value = true;
    await nextTick();
    vi.advanceTimersByTime(2_000);
    loading.value = false;
    await nextTick();

    expect(visible.value).toBe(false);
  });

  it('con retraso, una espera más corta no llega a enseñarlo', async () => {
    const { loading, visible } = gate({ delayMs: 400 });

    loading.value = true;
    await nextTick();
    vi.advanceTimersByTime(300);
    loading.value = false;
    await nextTick();
    vi.advanceTimersByTime(1_000);

    expect(visible.value).toBe(false);
  });

  it('con retraso, una espera larga lo enseña al pasar ese tiempo', async () => {
    const { loading, visible } = gate({ delayMs: 400 });

    loading.value = true;
    await nextTick();
    vi.advanceTimersByTime(399);
    expect(visible.value).toBe(false);
    vi.advanceTimersByTime(1);

    expect(visible.value).toBe(true);
  });

  it('si vuelve a cargar mientras espera para irse, se queda', async () => {
    const { loading, visible } = gate({ minMs: 500 });

    loading.value = true;
    await nextTick();
    loading.value = false;
    await nextTick();
    vi.advanceTimersByTime(200);
    loading.value = true;
    await nextTick();
    vi.advanceTimersByTime(1_000);

    expect(visible.value).toBe(true);
  });

  it('al acabar su ámbito no deja temporizadores', async () => {
    const { loading, scope } = gate({ minMs: 500 });

    loading.value = true;
    await nextTick();
    loading.value = false;
    await nextTick();
    scope.stop();

    expect(vi.getTimerCount()).toBe(0);
  });
});
