// Lo que no depende del estado de la taquilla del club (ClubAttendanceView): límites, formatos, el partido que se
// enseña de primeras, el estado del partido elegido y las cuentas del formulario de apuntar a mano.
import { offField } from '@/components/attendance/boxOfficeTeams';
import { fixtureName } from '@/components/attendance/ownMatch';
import { eurosToCents } from '@/components/passes/passes';
import type { MatchAttendanceDto } from '@/types/attendance';

export const MAX_TICKET_TYPES = 10;
export const MAX_COUNT = 100_000;

export const number = (value: number) => value.toLocaleString('es-ES');

export const fixture = (m: MatchAttendanceDto) => fixtureName(m.match, m.own);

export const result = (m: MatchAttendanceDto) =>
  m.match.homeGoals !== null && m.match.awayGoals !== null ? `${m.match.homeGoals} - ${m.match.awayGoals}` : null;

/** Sin partido elegido, arriba va el de hoy (o el que tenga la taquilla abierta), si no el próximo, si no el último. */
export function defaultMatch(list: MatchAttendanceDto[]) {
  const next = list
    .filter((m) => !m.started && !offField(m))
    .sort((a, b) => Date.parse(a.match.kickoffAt) - Date.parse(b.match.kickoffAt))[0];
  return list.find((m) => m.isOpen) ?? list.find((m) => m.isToday && !offField(m)) ?? next ?? list[0] ?? null;
}

export type HeroState = 'open' | 'today' | 'closedToday' | 'upcoming' | 'recorded' | 'pending' | 'off';
export function heroStateOf(m: MatchAttendanceDto | null): HeroState | null {
  if (!m) return null;
  if (m.isOpen) return 'open';
  if (offField(m)) return 'off';
  if (m.isToday) return m.recorded ? 'closedToday' : 'today';
  if (!m.started) return 'upcoming';
  return m.recorded ? 'recorded' : 'pending';
}

// El enlace de la puerta: hasta el día siguiente al del partido (y siempre para quitar el que haya).
export const doorLinkAvailable = (m: MatchAttendanceDto) => !offField(m) && (!m.started || m.isToday || m.hasDoorLink);
export const liveLink = (m: MatchAttendanceDto) => ({ name: 'club-box-office', params: { matchId: m.matchId } });

export interface Figures { people: number; tickets: number; free: number; revenue: number }

// Un partido sin cifras dice por qué en cada casilla, en vez de un 0 que parecería un partido sin público.
export function withoutFigures(m: MatchAttendanceDto) {
  if (m.recorded) return null;
  if (offField(m)) return m.match.status === 'Cancelled' ? 'Partido cancelado' : 'Partido aplazado';
  if (m.isToday) return 'Hoy: la taquilla aún no se ha abierto';
  return m.started ? 'Sin apuntar' : 'Por jugar';
}

// --- Apuntar o corregir a mano: cada tipo de entrada es una línea con lo escrito tal cual ---

export interface TicketLine { key: number; id: string | null; name: string; price: string; sold: string }

/** Un número entero de 0 a `MAX_COUNT` (vacío: `null`; mal escrito: `undefined`). */
export const parseCount = (text: string): number | null | undefined => {
  const value = text.trim().replace(/\./g, '');
  if (value === '') return null;
  if (!/^\d{1,6}$/.test(value)) return undefined;
  const count = Number(value);
  return count <= MAX_COUNT ? count : undefined;
};
export const lineCents = (line: TicketLine) => eurosToCents(line.price);
export const lineAmount = (line: TicketLine) => {
  const cents = lineCents(line);
  const sold = parseCount(line.sold);
  return cents === null || sold === undefined ? null : cents * (sold ?? 0);
};
export const lineInvalid = (line: TicketLine) => ({
  name: line.name.trim().length > 60 || (!line.name.trim() && (line.price.trim() !== '' || line.sold.trim() !== '')),
  price: lineCents(line) === null,
  sold: parseCount(line.sold) === undefined,
});
