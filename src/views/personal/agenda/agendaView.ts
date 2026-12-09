import type { PlannedSessionDto, SquadAgendaItemDto, SquadSummaryDto } from '@/types/api';
import type { AgendaCalendarItem, AgendaTeamRef } from '@/types/clubAgenda';
import { toDateKey } from '@/utils/format';

/** Los tramos de días de la Agenda del técnico, «Lo próximo» y lo que llega en la dirección, sin estado. */

/** Un valor de la dirección (`?plantilla=`, `?sesion=`): el texto, o null si no viene. */
export const queryText = (value: unknown) => (typeof value === 'string' && value ? value : null);

export type DayRange = { from: string; to: string };

/** Lo pedido de un tramo: las sesiones propias, lo de cada plantilla y lo que no ha llegado (con su porqué). */
export interface Loaded {
  range: DayRange;
  sessions: PlannedSessionDto[];
  squads: { squad: SquadSummaryDto; items: SquadAgendaItemDto[] }[];
  errors: string[];
}

export function shiftDays(days: number, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return date;
}

/** «Lo próximo»: de dos semanas atrás a cinco por delante de hoy. */
export const upcomingRangeOf = (today = new Date()): DayRange => ({ from: toDateKey(shiftDays(-14, today)), to: toDateKey(shiftDays(35, today)) });

/** La ventana de entrada: el mes del calendario de hoy (sea cual sea la vista, la de hoy cabe en él) y «Lo próximo». */
export function baseRangeOf(upcoming: DayRange, today = new Date()): DayRange {
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const gridStart = shiftDays(-((first.getDay() + 6) % 7), first);
  const month = { from: toDateKey(gridStart), to: toDateKey(shiftDays(41, gridStart)) };
  return {
    from: month.from < upcoming.from ? month.from : upcoming.from,
    to: month.to > upcoming.to ? month.to : upcoming.to,
  };
}

export const contains = (outer: DayRange, inner: DayRange) => inner.from >= outer.from && inner.to <= outer.to;
export const dayOf = (startsAt: string) => toDateKey(new Date(startsAt));
export const inDays = (range: DayRange, startsAt: string) => {
  const day = dayOf(startsAt);
  return day >= range.from && day <= range.to;
};

/**
 * «Lo próximo»: los entrenamientos y partidos de la ventana, lo último ya realizado (atenuado, como referencia) y lo que
 * queda; con todas las plantillas juntas (`teamRef`), cada cosa con su equipo y algunas más.
 */
export function upcomingItems(
  squads: Loaded['squads'],
  window: DayRange,
  showsSquad: (squad: SquadSummaryDto) => boolean,
  teamRef: ((squad: SquadSummaryDto) => AgendaTeamRef) | null,
): AgendaCalendarItem[] {
  const list = squads
    .filter(({ squad }) => showsSquad(squad))
    .flatMap(({ squad, items }) => items.filter((i) => inDays(window, i.startsAt)).map((i): AgendaCalendarItem => (teamRef ? { ...i, team: teamRef(squad) } : i)))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime() || (a.kind === 'Match' ? 0 : 1) - (b.kind === 'Match' ? 0 : 1));
  return [...list.filter((i) => i.done).slice(-1), ...list.filter((i) => !i.done).slice(0, teamRef ? 8 : 6)];
}
