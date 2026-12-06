/**
 * Medidas y horas comunes de los calendarios con FullCalendar (TrainingCalendar, el de la plantilla y la agenda del club,
 * y AgendaCalendar, el de la Agenda del técnico).
 *
 * Todas las vistas caben en el mismo panel: el mes entero (seis semanas con sitio para dos cosas por día; si hay más,
 * «+N más») marca el alto, y Semana y Día lo comparten con las horas desplazándose por dentro, en lugar de alargar la
 * página con todo el día.
 */

/** Alto mínimo de cada media hora en Semana y Día: una sesión de 45 minutos enseña hora, título y tipo. */
export const SLOT_MIN_PX = 40;
/** Alto de cada semana del mes y de la fila con los nombres de los días. */
export const MONTH_ROW_PX = 90;
export const MONTH_HEADER_PX = 36;
/** Alto del calendario en Mes, Semana y Día. */
export const CALENDAR_HEIGHT_PX = 6 * MONTH_ROW_PX + MONTH_HEADER_PX;

// De 9 a 22 como poco: las horas de un club amateur.
const FIRST_HOUR = 9;
const LAST_HOUR = 22;
// Al abrir Semana o Día, lo primero que hay queda arriba con esta hora de margen por encima.
const SCROLL_LEAD_HOURS = 1;

export interface CalendarSpan {
  start: Date;
  end: Date;
}

export interface TimeGridHours {
  /** Primera y última hora de Semana y Día (`slotMinTime` y `slotMaxTime`). */
  min: string;
  max: string;
  /** Hora a la que se abren desplazadas (`scrollTime`): la de lo primero que haya, o el principio si no hay nada. */
  scroll: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const time = (hour: number) => `${pad(hour)}:00:00`;

/** Horas de Semana y Día: de 9 a 22, ampliadas si algo empieza antes o acaba después, y dónde abrirlas. */
export function timeGridHours(spans: readonly CalendarSpan[]): TimeGridHours {
  let min = FIRST_HOUR;
  let max = LAST_HOUR;
  let earliest: number | null = null;
  for (const { start, end } of spans) {
    min = Math.min(min, start.getHours());
    max = Math.max(max, end.getDate() !== start.getDate() ? 24 : end.getHours() + (end.getMinutes() ? 1 : 0));
    earliest = Math.min(earliest ?? start.getHours(), start.getHours());
  }
  const scroll = earliest === null ? min : Math.max(min, earliest - SCROLL_LEAD_HOURS);
  return { min: time(min), max: time(max), scroll: time(scroll) };
}
