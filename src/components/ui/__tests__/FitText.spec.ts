import { afterEach, describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import FitText from '@/components/ui/FitText.vue';

// El navegador de las pruebas no maqueta: el ancho de la caja y el del texto (a su tamaño de 12 px) se fijan a mano.
function measure(box: Element, available: number, natural: number) {
  const text = box.firstElementChild as HTMLElement;
  Object.defineProperty(box, 'clientWidth', { configurable: true, get: () => available });
  text.getBoundingClientRect = () => new DOMRect(0, 0, natural * ((parseFloat(text.style.fontSize) || 12) / 12), 16);
}

async function render(available: number, natural: number) {
  const wrapper = mount(FitText, { props: { text: 'tecnico.cd-vallobin@datosfake.test' }, attrs: { style: 'font-size: 12px' }, attachTo: document.body });
  measure(wrapper.element, available, natural);
  await wrapper.setProps({ text: 'tecnico.cd-vallobin@datosfake.test ' });
  await flushPromises();
  return wrapper;
}

const sizeOf = (wrapper: Awaited<ReturnType<typeof render>>) => (wrapper.element.firstElementChild as HTMLElement).style.fontSize;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('texto en una línea', () => {
  it('si cabe, a su tamaño y sin título', async () => {
    const wrapper = await render(200, 150);
    expect(sizeOf(wrapper)).toBe('');
    expect(wrapper.attributes('title')).toBeUndefined();
  });

  it('si no cabe, la letra encoge lo justo para que quepa entero', async () => {
    const wrapper = await render(220, 240);
    expect(sizeOf(wrapper)).toBe('11px');
    expect(wrapper.attributes('title')).toBeUndefined();
  });

  it('nunca por debajo de text-2xs (11 px): se queda en él, se corta y el texto entero va en el título', async () => {
    const wrapper = await render(100, 240);
    expect(sizeOf(wrapper)).toBe('11px');
    expect(wrapper.attributes('title')).toBe('tecnico.cd-vallobin@datosfake.test ');
  });
});
