import { mount, RouterLinkStub } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppFooter from '@/components/layout/AppFooter.vue';
import { copyrightHolder, legalEntity } from '@/legal/entity';
import { useConsentStore } from '@/stores/consent';

const mountFooter = () => mount(AppFooter, { global: { stubs: { RouterLink: RouterLinkStub } } });

afterEach(() => {
  vi.useRealTimers();
});

describe('pie de página', () => {
  it('lleva una fila de enlaces: asistencia, fuentes de datos y los textos legales', () => {
    const wrapper = mountFooter();

    const internal = wrapper.findAllComponents(RouterLinkStub).map((link) => [link.text(), link.props('to')]);
    expect(internal).toEqual([
      ['Fuentes de datos', '/fuentes-de-datos'],
      ['Condiciones de uso', '/condiciones'],
      ['Política de privacidad', '/privacidad'],
      ['Política de cookies', '/cookies'],
    ]);
    expect(wrapper.get('a[href^="mailto:"]').attributes('href')).toBe(`mailto:${legalEntity.supportEmail}`);
    expect(wrapper.get('a[href^="mailto:"]').text()).toBe('Asistencia');
    expect(wrapper.findAll('nav li')).toHaveLength(6);
  });

  it('ya no enlaza a las webs de las que salen los datos: eso va en «Fuentes de datos»', () => {
    const wrapper = mountFooter();

    expect(wrapper.html()).not.toContain('futbolasturiano.es');
    expect(wrapper.html()).not.toContain('asturfutbol.es');
  });

  it('«Preferencias de cookies» abre las preferencias, con el icono del interruptor', async () => {
    const wrapper = mountFooter();
    const open = vi.spyOn(useConsentStore(), 'openPreferences').mockImplementation(() => {});

    const button = wrapper.get('button');
    expect(button.text()).toBe('Preferencias de cookies');
    expect(button.find('svg').exists()).toBe(true);
    await button.trigger('click');

    expect(open).toHaveBeenCalledOnce();
  });

  it('el «©» lleva el año en curso y el titular de los textos legales', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2031-03-15T12:00:00Z'));

    const wrapper = mountFooter();

    expect(wrapper.get('footer p').text()).toBe(`© 2031 ${copyrightHolder}`);
  });
});
