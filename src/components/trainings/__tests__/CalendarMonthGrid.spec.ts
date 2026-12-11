import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CalendarMonthGrid from '@/components/trainings/CalendarMonthGrid.vue';

const mountMonth = (dots = {}) =>
  mount(CalendarMonthGrid, { props: { month: '2026-12-01', selected: '2026-12-13', dots }, attachTo: document.body });

describe('el mes del calendario en el móvil (como el del iPhone)', () => {
  it('pinta los días del mes con el elegido marcado y lo que hay cada día', () => {
    const wrapper = mountMonth({
      '2026-12-13': [{ key: 'm', color: 'bg-action', label: 'Partido contra UD San Claudio' }],
    });
    const days = wrapper.findAll('button[role="gridcell"]');
    expect(days).toHaveLength(31);
    const selected = wrapper.get('[aria-selected="true"]');
    expect(selected.text()).toBe('13');
    expect(selected.attributes('aria-label')).toBe('Domingo, 13 de diciembre: Partido contra UD San Claudio');
    expect(selected.findAll('.rounded-full.h-1\\.5')).toHaveLength(1);
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('Diciembre de 2026');
    wrapper.unmount();
  });

  it('con más de tres cosas en un día, tres puntos y un «+»', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ key: `e${i}`, color: 'bg-slate-400', label: `Cosa ${i}` }));
    const wrapper = mountMonth({ '2026-12-05': many });
    const day = wrapper.findAll('button[role="gridcell"]')[4];
    expect(day.findAll('.rounded-full.h-1\\.5')).toHaveLength(3);
    expect(day.text()).toContain('+');
    wrapper.unmount();
  });

  it('al tocar un día lo elige y las flechas del teclado mueven el día', async () => {
    const wrapper = mountMonth();
    await wrapper.findAll('button[role="gridcell"]')[19].trigger('click');
    expect(wrapper.emitted('select')?.[0]).toEqual(['2026-12-20']);

    const grid = wrapper.get('[role="grid"]');
    await grid.trigger('keydown', { key: 'ArrowRight' });
    await grid.trigger('keydown', { key: 'ArrowUp' });
    expect(wrapper.emitted('select')?.slice(1)).toEqual([['2026-12-14'], ['2026-12-06']]);
    wrapper.unmount();
  });
});
