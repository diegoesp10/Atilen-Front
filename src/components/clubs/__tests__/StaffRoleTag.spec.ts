import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import StaffRoleTag from '@/components/clubs/StaffRoleTag.vue';
import { staffRoleIcons, staffRoleLabels } from '@/utils/format';
import type { StaffRole } from '@/types/api';

describe('etiqueta de puesto y equipo', () => {
  it('dice qué es el técnico y de qué equipo: «Fisio · CD Vallobín», y el lector oye «Fisio de CD Vallobín»', () => {
    const wrapper = mount(StaffRoleTag, { props: { role: 'Physio', teamName: 'CD Vallobín', teamShortName: 'VAL', crestUrl: null } });

    // Lo que se anuncia: sin las iniciales del escudo, que son decorativas.
    const spoken = wrapper.element.cloneNode(true) as HTMLElement;
    spoken.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
    expect(spoken.textContent.replace(/\s+/g, ' ').trim()).toBe('Fisio de CD Vallobín');
    expect(wrapper.get('.sr-only').text()).toBe('de');
    expect(wrapper.html()).toContain('kit-medical');
  });

  it('cada puesto tiene su icono', () => {
    for (const role of Object.keys(staffRoleLabels) as StaffRole[]) {
      const wrapper = mount(StaffRoleTag, { props: { role, teamName: 'CD Vallobín B' } });
      expect(wrapper.text()).toContain(staffRoleLabels[role]);
      expect(wrapper.html()).toContain(staffRoleIcons[role]);
    }
  });
});
