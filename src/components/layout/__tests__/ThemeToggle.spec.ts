import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import ThemeToggle from '@/components/layout/ThemeToggle.vue';
import { useSettingsStore } from '@/stores/settings';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('sol y luna de la cabecera (sin sesión)', () => {
  it('con el oscuro puesto ofrece el claro y al pulsarlo lo aplica; después, la luna para volver', async () => {
    const wrapper = mount(ThemeToggle);
    const button = wrapper.get('button');

    expect(button.attributes('aria-label')).toBe('Cambiar al tema claro');
    expect(wrapper.get('[data-icon]').attributes('data-icon')).toBe('sun');

    await button.trigger('click');

    expect(useSettingsStore().theme).toBe('light');
    expect(button.attributes('aria-label')).toBe('Cambiar al tema oscuro');
    expect(wrapper.get('[data-icon]').attributes('data-icon')).toBe('moon');
  });

  it('en el menú de hamburguesa dice el tema al que pasa', async () => {
    const wrapper = mount(ThemeToggle, { props: { variant: 'row' } });

    expect(wrapper.text()).toBe('Tema claro');
    await wrapper.get('button').trigger('click');
    expect(wrapper.text()).toBe('Tema oscuro');
  });
});
