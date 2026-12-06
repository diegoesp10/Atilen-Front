import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useLoadingStore } from '@/stores/loading';
import { LOADER_GIVE_UP_MS, LOADER_REVEAL_MS, LOADER_SLOW_MS } from '@/utils/loaderTiming';

// El primer fotograma llega en el momento: el indicador cuenta como pintado al montarse.
function paintAtOnce() {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(performance.now());
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
}

describe('LoadingState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('dice qué se carga, con el esqueleto de su forma, y se apunta como indicador a la vista mientras está', () => {
    paintAtOnce();
    const loading = useLoadingStore();

    const wrapper = mount(LoadingState, { props: { label: 'Cargando la ficha', shape: 'profile' } });

    const status = wrapper.get('[role="status"]');
    expect(status.text()).toContain('Cargando la ficha…');
    expect(status.attributes('aria-busy')).toBe('true');
    expect(wrapper.findAll('.skeleton').length).toBeGreaterThan(5);
    expect(loading.placeholderCount).toBe(1);
    expect(loading.holdMs()).toBeGreaterThan(0);

    wrapper.unmount();
    expect(loading.placeholderCount).toBe(0);
    expect(loading.holdMs()).toBe(0);
  });

  it('una etiqueta que ya trae los puntos suspensivos no los repite', () => {
    const wrapper = mount(LoadingState, { props: { label: 'Preparando la previa…' } });

    expect(wrapper.text()).toContain('Preparando la previa…');
    expect(wrapper.text()).not.toContain('……');
  });

  it('«mark» es solo el logotipo y la etiqueta; un hueco propio sustituye al esqueleto de la forma', () => {
    const mark = mount(LoadingState, { props: { label: 'Confirmando el pago', shape: 'mark' } });
    expect(mark.findAll('.skeleton')).toHaveLength(0);

    const custom = mount(LoadingState, {
      props: { label: 'Calculando el previsor', shape: 'page' },
      slots: { default: '<div class="skeleton own-shape" />' },
    });
    expect(custom.findAll('.skeleton')).toHaveLength(1);
    expect(custom.find('.own-shape').exists()).toBe(true);
  });

  it('si tarda, lo dice; si no llega, ofrece volver a intentarlo y vuelve a esperar', async () => {
    const onRetry = vi.fn();
    const wrapper = mount(LoadingState, { props: { label: 'Cargando el equipo', shape: 'page', onRetry } });

    expect(wrapper.text()).not.toContain('Está tardando más de lo normal');
    await vi.advanceTimersByTimeAsync(LOADER_SLOW_MS);
    expect(wrapper.text()).toContain('Está tardando más de lo normal');

    await vi.advanceTimersByTimeAsync(LOADER_GIVE_UP_MS - LOADER_SLOW_MS);
    expect(wrapper.text()).toContain('No llega la respuesta');
    expect(wrapper.find('.skeleton').exists()).toBe(false);
    expect(wrapper.get('[role="status"]').attributes('aria-busy')).toBe('false');

    await wrapper.get('button').trigger('click');
    expect(onRetry).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Cargando el equipo…');
    expect(wrapper.text()).not.toContain('Está tardando más de lo normal');
  });

  it('al irse no deja temporizadores', () => {
    const wrapper = mount(LoadingState, { props: { label: 'Cargando' } });

    wrapper.unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('lo que ocupa su sitio entra con un fundido, solo si el indicador llegó a verse', async () => {
    const animate = vi.fn();
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true, writable: true });
    try {
      const Page = defineComponent({
        components: { LoadingState },
        setup: () => ({ loading: ref(true) }),
        template: '<div><LoadingState v-if="loading" label="Cargando la ficha" /><p v-else class="content">Datos</p></div>',
      });

      // Sin llegar a pintarse (la respuesta en el mismo fotograma): el contenido sale sin más.
      vi.stubGlobal('requestAnimationFrame', () => 1);
      vi.stubGlobal('cancelAnimationFrame', () => undefined);
      const quick = mount(Page, { attachTo: document.body });
      (quick.vm as unknown as { loading: boolean }).loading = false;
      await nextTick();
      await nextTick();
      expect(animate).not.toHaveBeenCalled();

      paintAtOnce();
      const seen = mount(Page, { attachTo: document.body });
      (seen.vm as unknown as { loading: boolean }).loading = false;
      await nextTick();
      await nextTick();
      expect(animate).toHaveBeenCalledOnce();
      expect(animate.mock.contexts[0]).toBe(seen.get('.content').element);
      expect(animate.mock.calls[0]![1]).toMatchObject({ duration: LOADER_REVEAL_MS });
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'animate', original);
      else delete (HTMLElement.prototype as { animate?: unknown }).animate;
    }
  });
});
