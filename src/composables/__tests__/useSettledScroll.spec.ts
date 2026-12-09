import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettledScroll } from '@/composables/useSettledScroll';

// Un ResizeObserver de mentira: la prueba decide cuándo cambia de alto la página.
let resize: (() => void) | null = null;
const disconnect = vi.fn();
class FakeResizeObserver {
  constructor(callback: () => void) {
    resize = callback;
  }
  observe() {}
  disconnect() {
    disconnect();
    resize = null;
  }
}

function section() {
  const el = document.createElement('section');
  el.scrollIntoView = vi.fn();
  document.body.append(el);
  return el;
}

// Cada prueba deja de vigilar al acabar, para que sus escuchas no lleguen a la siguiente.
const scopes: ReturnType<typeof effectScope>[] = [];
function settled(settleMs?: number) {
  const scope = effectScope();
  scopes.push(scope);
  const { reveal } = scope.run(() => useSettledScroll(settleMs))!;
  return { reveal, scope };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  disconnect.mockClear();
});

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('useSettledScroll', () => {
  it('baja al momento y vuelve a bajar cada vez que lo de arriba cambia de alto', () => {
    const target = section();
    const { reveal } = settled();

    reveal(target);
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });

    resize?.();
    resize?.();
    expect(target.scrollIntoView).toHaveBeenCalledTimes(3);
  });

  it('deja de vigilar en cuanto la persona se mueve por la página', () => {
    const target = section();
    const { reveal } = settled();

    reveal(target);
    window.dispatchEvent(new Event('wheel'));

    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(resize).toBeNull();
  });

  it('deja de vigilar pasado el tiempo y al desmontarse quien lo usa', () => {
    const first = section();
    const { reveal, scope } = settled(1000);

    reveal(first);
    vi.advanceTimersByTime(1000);
    expect(disconnect).toHaveBeenCalledTimes(1);

    reveal(section());
    scope.stop();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });

  it('una sección nueva sustituye a la anterior: solo se mantiene la última', () => {
    const first = section();
    const second = section();
    const { reveal } = settled();

    reveal(first);
    reveal(second);
    resize?.();

    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(first.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(second.scrollIntoView).toHaveBeenCalledTimes(2);
  });
});
