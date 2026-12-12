import { describe, expect, it } from 'vitest';
import { CALENDAR_HEIGHT_PX, LIST_DAY_STACKED_CLASS, MONTH_HEADER_PX, MONTH_ROW_PX, listTodayOptions, narrowListOptions, timeGridHours } from '@/components/trainings/calendarLayout';

// En hora local, como las pinta el calendario.
const span = (day: number, hour: number, minute: number, minutes: number) => {
  const start = new Date(2026, 11, day, hour, minute);
  return { start, end: new Date(start.getTime() + minutes * 60_000) };
};

describe('calendario: medidas', () => {
  it('Semana y Día comparten el alto del mes entero', () => {
    expect(CALENDAR_HEIGHT_PX).toBe(6 * MONTH_ROW_PX + MONTH_HEADER_PX);
  });
});

describe('calendario: horas de Semana y Día', () => {
  it('sin nada, de 9 a 22 y abiertas al principio', () => {
    expect(timeGridHours([])).toEqual({ min: '09:00:00', max: '22:00:00', scroll: '09:00:00' });
  });

  it('se abren una hora antes de lo primero que hay', () => {
    expect(timeGridHours([span(7, 20, 0, 90), span(8, 19, 30, 90)]).scroll).toBe('18:00:00');
  });

  it('lo primero de la mañana se abre al principio, sin pasar de la primera hora', () => {
    expect(timeGridHours([span(7, 9, 30, 60)]).scroll).toBe('09:00:00');
  });

  it('se amplían si algo empieza antes o acaba después', () => {
    const hours = timeGridHours([span(7, 8, 0, 60), span(8, 21, 30, 60)]);
    expect(hours.min).toBe('08:00:00');
    expect(hours.max).toBe('23:00:00');
    expect(hours.scroll).toBe('08:00:00');
  });

  it('lo que pasa de medianoche llega hasta las 24', () => {
    expect(timeGridHours([span(7, 23, 0, 120)]).max).toBe('24:00:00');
  });
});

describe('calendario: la lista en una caja estrecha', () => {
  it('sin medir todavía o con sitio, la lista va como siempre', () => {
    expect(narrowListOptions(0)).toEqual({});
    expect(narrowListOptions(336)).toEqual({});
    expect(narrowListOptions(900)).toEqual({});
  });

  it('por debajo de 336 px, el día y la fecha van cortos, al lado de sus eventos', () => {
    const options = narrowListOptions(280);
    expect(options).toMatchObject({ listDayFormat: { weekday: 'short' }, listDayAltFormat: { day: 'numeric', month: 'short' } });
    expect(options).not.toHaveProperty('listDayClass');
  });

  it('por debajo de 260 px, el día va además encima de sus eventos', () => {
    expect(narrowListOptions(240)).toMatchObject({ listDayFormat: { weekday: 'short' }, listDayClass: LIST_DAY_STACKED_CLASS });
  });

  it('hoy lleva el corte de los rótulos en el nombre del día, no en su fecha ni en los demás días', () => {
    const { listDayHeaderInnerClass } = listTodayOptions;
    expect(listDayHeaderInnerClass({ level: 0, isToday: true })).toContain('slant-fill');
    expect(listDayHeaderInnerClass({ level: 1, isToday: true })).toBe('');
    expect(listDayHeaderInnerClass({ level: 0, isToday: false })).toBe('');
  });
});
