import { describe, expect, it } from 'vitest';
import { firstSelectable, monthRange, monthTitle, monthWeeks, sameMonth, shiftMonth } from '@/components/trainings/calendarMonth';

describe('el mes del calendario en el móvil', () => {
  it('pone los días del mes en semanas de lunes a domingo, con huecos delante y detrás', () => {
    // Diciembre de 2026 empieza en martes y acaba en jueves.
    const weeks = monthWeeks('2026-12-11');
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });

  it('un febrero que empieza en lunes ocupa justo cuatro semanas', () => {
    const weeks = monthWeeks('2027-02-15');
    expect(weeks).toHaveLength(4);
    expect(weeks[0][0]).toBe('2027-02-01');
    expect(weeks[3][6]).toBe('2027-02-28');
  });

  it('el rango del mes va del día 1 al último', () => {
    expect(monthRange('2026-12-11')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(monthRange('2028-02-03')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('cambia de mes y de año', () => {
    expect(shiftMonth('2026-12-11', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-01-31', -1)).toBe('2025-12-01');
    expect(sameMonth('2026-12-01', '2026-12-31')).toBe(true);
  });

  it('elige hoy si es su mes y, si no, el día 1', () => {
    expect(firstSelectable('2026-12-01', '2026-12-11')).toBe('2026-12-11');
    expect(firstSelectable('2027-01-20', '2026-12-11')).toBe('2027-01-01');
  });

  it('escribe el mes como su título', () => {
    expect(monthTitle('2026-12-11')).toBe('Diciembre de 2026');
  });
});
