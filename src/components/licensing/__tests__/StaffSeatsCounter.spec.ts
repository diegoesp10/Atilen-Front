import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import StaffSeatsCounter from '@/components/licensing/StaffSeatsCounter.vue';

const mountCounter = (used: number, limit: number) => mount(StaffSeatsCounter, { props: { used, limit } });
const slots = (wrapper: ReturnType<typeof mountCounter>) => wrapper.findAll('[aria-hidden="true"] > span');

describe('contador de técnicos de la licencia', () => {
  it('enseña «4/10», cuántas plazas quedan y una casilla por plaza', () => {
    const wrapper = mountCounter(4, 10);

    expect(wrapper.text()).toContain('4/10');
    expect(wrapper.text()).toContain('Te quedan 6 plazas');
    expect(wrapper.get('[aria-label]').attributes('aria-label')).toBe('4 de 10 técnicos nombrados');
    expect(slots(wrapper)).toHaveLength(10);
    expect(slots(wrapper).filter((s) => s.classes('bg-brand-500'))).toHaveLength(4);
  });

  it('con una sola plaza libre lo dice en singular', () => {
    expect(mountCounter(9, 10).text()).toContain('Te queda 1 plaza');
  });

  it('sin plazas libres avisa, y con más nombrados que plazas lo marca como error', () => {
    const full = mountCounter(10, 10);
    expect(full.text()).toContain('Sin plazas libres');
    expect(slots(full).every((s) => s.classes('bg-warning'))).toBe(true);

    const over = mountCounter(12, 10);
    expect(over.text()).toContain('2 por encima de tus plazas');
    expect(over.text()).toContain('12/10');
  });

  it('con muchas plazas, una barra en vez de casillas', () => {
    const wrapper = mountCounter(15, 60);

    expect(slots(wrapper)).toHaveLength(0);
    expect(wrapper.get('[aria-hidden="true"] > div').attributes('style')).toContain('width: 25%');
  });
});
