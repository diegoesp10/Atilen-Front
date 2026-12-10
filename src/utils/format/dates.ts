// --- Fechas y horas ---

const dateTime = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });

const timeOnly = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const dayHeading = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const dayMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });

export const formatKickoff = (iso: string) => dateTime.format(new Date(iso));
export const formatTime = (iso: string) => timeOnly.format(new Date(iso));
/** "sábado, 17 de octubre" (con mayúscula inicial). */
export const formatDayHeading = (iso: string) => {
  const text = dayHeading.format(new Date(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
/** «Hoy», «Mañana» o «Dentro de 5 días», contando días del calendario (no horas). */
export const formatDaysUntil = (iso: string, now = new Date()) => {
  const day = new Date(iso);
  const days = Math.round(
    (new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000,
  );
  return days <= 0 ? 'Hoy' : days === 1 ? 'Mañana' : `Dentro de ${days} días`;
};
/** Fecha local "yyyy-mm-dd" para agrupar partidos por día. */
export const localDayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** Rango de fechas de una jornada: "17 oct" o "17 oct – 18 oct". */
export const formatDayRange = (startIso: string, endIso: string) => {
  const start = dayMonth.format(new Date(startIso));
  const end = dayMonth.format(new Date(endIso));
  return start === end ? start : `${start} – ${end}`;
};
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));

const spainDay = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long', year: 'numeric' });
/** El día en España, con letras («9 de enero de 2027»): como lo escriben los correos y los documentos de la API. */
export const formatSpainDay = (at: string | Date) => spainDay.format(typeof at === 'string' ? new Date(at) : at);

/** Día local en formato YYYY-MM-DD (el calendario y las fechas de la API van por días). */
export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
