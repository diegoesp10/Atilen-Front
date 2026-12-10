import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { describe, expect, it } from 'vitest';
import TeamSwitcher from '@/components/teams/TeamSwitcher.vue';
import type { TeamSwitcherOption } from '@/components/teams/teamSwitcher';

const options: TeamSwitcherOption[] = [
  { id: null, name: 'Todo el club', icon: 'layer-group', caption: '2 equipos' },
  { id: 'first', name: 'CD Vallobín', shortName: 'VAL', caption: 'Regional Preferente', status: { label: 'Abierta', tone: 'green', live: true } },
  { id: 'filial', name: 'CD Vallobín B', shortName: 'VAL B', caption: 'Sin liga esta temporada' },
];

const mountSwitcher = (modelValue: string | null = 'first') =>
  mount(TeamSwitcher, {
    props: { options, modelValue },
    slots: { footer: '<a href="#equipos" role="menuitem" data-menu-item class="menu-item">Añadir equipos al club</a>' },
    attachTo: document.body,
  });

describe('selector de equipo', () => {
  it('el botón enseña el equipo elegido con su liga', () => {
    const wrapper = mountSwitcher();
    const trigger = wrapper.get('button[aria-haspopup="menu"]');

    expect(trigger.text()).toContain('CD Vallobín');
    expect(trigger.text()).toContain('Regional Preferente');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it('la lista marca el elegido, enseña el estado de cada equipo y el pie para añadir equipos', async () => {
    const wrapper = mountSwitcher();
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');

    const items = wrapper.findAll('[role="menuitemradio"]');
    expect(items.map((i) => i.attributes('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(items[1]!.text()).toContain('Abierta');
    expect(wrapper.get('[role="menu"]').text()).toContain('Añadir equipos al club');
  });

  it('elegir otro equipo lo avisa y cierra la lista; el mismo no avisa', async () => {
    const wrapper = mountSwitcher();
    const trigger = wrapper.get('button[aria-haspopup="menu"]');

    await trigger.trigger('click');
    await wrapper.findAll('[role="menuitemradio"]')[0]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await trigger.trigger('click');
    await wrapper.findAll('[role="menuitemradio"]')[1]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  });

  it('con el teclado: flecha abajo abre con el foco en el elegido y las flechas llegan hasta el pie', async () => {
    const wrapper = mountSwitcher('filial');
    await wrapper.get('button[aria-haspopup="menu"]').trigger('keydown', { key: 'ArrowDown' });
    await nextTick();

    const items = wrapper.findAll<HTMLElement>('[data-menu-item]');
    expect(document.activeElement).toBe(items[2]!.element);

    await items[2]!.trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toContain('Añadir equipos al club');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('button[aria-haspopup="menu"]').element);
  });
});
