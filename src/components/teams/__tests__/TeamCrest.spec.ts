import { enableAutoUnmount, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { apiBaseUrl } from '@/api/http';
import TeamCrest from '@/components/teams/TeamCrest.vue';

enableAutoUnmount(afterEach);

const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]');

describe('escudo de un equipo (TeamCrest)', () => {
  it('pinta la miniatura y, al pulsarlo, abre en grande el escudo original', async () => {
    const wrapper = mount(TeamCrest, { props: { src: '/api/teams/1/crest?v=2', name: 'CD Vallobín', size: 'sm' }, attachTo: document.body });
    await nextTick();
    expect(wrapper.find('img').attributes('src')).toBe(`${apiBaseUrl}/api/teams/1/crest?v=2&size=128`);
    expect(wrapper.attributes('aria-label')).toBe('Ver en grande el escudo de CD Vallobín');

    await wrapper.trigger('click');
    expect(dialog()?.querySelector('img')?.getAttribute('src')).toBe(`${apiBaseUrl}/api/teams/1/crest?v=2`);
  });

  it('sin escudo, las iniciales no se amplían', async () => {
    const wrapper = mount(TeamCrest, { props: { src: null, name: 'Club Deportivo Vallobín', shortName: 'VAL' }, attachTo: document.body });
    await nextTick();
    expect(wrapper.text()).toBe('VAL');
    expect(wrapper.attributes('role')).toBeUndefined();
    await wrapper.trigger('click');
    expect(dialog()).toBeNull();
  });

  it('en un selector (zoomable en false), pulsarlo no abre nada', async () => {
    const wrapper = mount(TeamCrest, { props: { src: '/api/teams/1/crest', name: 'CD Vallobín', zoomable: false }, attachTo: document.body });
    await nextTick();
    expect(wrapper.attributes('role')).toBeUndefined();
    await wrapper.trigger('click');
    expect(dialog()).toBeNull();
  });
});
