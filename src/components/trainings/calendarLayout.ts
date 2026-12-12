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

// La lista en una caja estrecha. La columna del día es la cuarta parte de la fila: por debajo de 336 px no caben
// «miércoles» ni «septiembre», que se montan sobre lo de al lado, así que el día y la fecha van cortos («mié» y
// «23 sept»). Por debajo de 260 px (móviles de 280 a 300 px) el día va además encima de sus eventos: al lado les quitaba
// el ancho y el nombre del rival se partía letra a letra.
const LIST_SHORT_BELOW_PX = 336;
const LIST_STACK_BELOW_PX = 260;
/** Clase de la fila del día apilada (calendar-theme.css). */
export const LIST_DAY_STACKED_CLASS = 'tt-list-day-stacked';

/**
 * El día de hoy en la lista, con el corte de los rótulos en vez de la pastilla redonda del tema (calendar-theme.css). Solo
 * el nombre del día (nivel 0): la fecha que va al lado es texto.
 */
export const listTodayOptions = {
  listDayHeaderInnerClass: (info: { level: number; isToday: boolean }) => (info.level === 0 && info.isToday ? 'tt-list-today slant-fill' : ''),
};

/** Lo que cambia en la lista según el ancho del calendario (0 mientras no se ha medido: nada). */
export function narrowListOptions(boxWidth: number) {
  if (boxWidth <= 0 || boxWidth >= LIST_SHORT_BELOW_PX) return {};
  return {
    listDayFormat: { weekday: 'short' },
    listDayAltFormat: { day: 'numeric', month: 'short' },
    ...(boxWidth < LIST_STACK_BELOW_PX ? { listDayClass: LIST_DAY_STACKED_CLASS } : {}),
  } as const;
}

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
