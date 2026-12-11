import { toDateKey } from '@/utils/format';

/**
 * El mes de los calendarios en el móvil (CalendarMonthGrid), como el del Calendario del iPhone: solo los días del mes,
 * en semanas de lunes a domingo, con huecos delante del día 1 y detrás del último. Todo va por días (claves AAAA-MM-DD,
 * las de toDateKey) para no depender de horas ni de cambios de horario.
 */

/** La fecha de una clave AAAA-MM-DD, a mediodía: lejos de la medianoche, un cambio de horario no la mueve de día. */
export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

/** Las semanas del mes de `day`, de lunes a domingo; null en los huecos de antes del día 1 y de después del último. */
export function monthWeeks(day: string): (string | null)[][] {
  const date = fromDateKey(day);
  const [year, month] = [date.getFullYear(), date.getMonth()];
  const lead = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0, 12).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, i) => toDateKey(new Date(year, month, i + 1, 12))),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** Primer y último día del mes de `day` (lo que el padre tiene que cargar). */
export function monthRange(day: string): { from: string; to: string } {
  const date = fromDateKey(day);
  return {
    from: toDateKey(new Date(date.getFullYear(), date.getMonth(), 1, 12)),
    to: toDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)),
  };
}

/** El día 1 del mes que queda `delta` meses antes (negativo) o después del de `day`. */
export function shiftMonth(day: string, delta: number): string {
  const date = fromDateKey(day);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + delta, 1, 12));
}

export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);

const monthTitleFormat = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

/** «Diciembre de 2026», como el título del mes de FullCalendar. */
export function monthTitle(day: string): string {
  const text = monthTitleFormat.format(fromDateKey(day));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const dayLabelFormat = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

/** «Lunes, 7 de diciembre», para el lector de pantalla de cada día. */
export function dayLabel(day: string): string {
  const text = dayLabelFormat.format(fromDateKey(day));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** El día que se elige al llegar a un mes: hoy si es el mes de hoy y, si no, el día 1. */
export const firstSelectable = (month: string, today: string) => (sameMonth(month, today) ? today : shiftMonth(month, 0));

/** Una marca (punto de color) de lo que hay un día, con lo que es para el lector de pantalla. */
export interface CalendarDot {
  key: string;
  /** Clase del color del punto (bg-*). */
  color: string;
  label: string;
}
