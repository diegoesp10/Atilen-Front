import type { MatchDto, MatchStatus } from '@/types/api';

// --- Partidos: estado, resultado y rival ---

export const matchStatusLabels: Record<MatchStatus, string> = {
  Scheduled: 'Programado',
  InProgress: 'En juego',
  Played: 'Finalizado',
  Postponed: 'Aplazado',
  Cancelled: 'Cancelado',
};

/**
 * Estado que se enseña de un partido. Uno «Programado» cuya hora ya pasó (o «En juego» desde hace más de tres horas) ya
 * se ha jugado: no está pendiente, solo falta que llegue su resultado de futbolasturiano.es.
 */
export type MatchDisplayStatus = MatchStatus | 'AwaitingResult';

const MATCH_LENGTH_MS = 3 * 60 * 60 * 1000;

export function matchDisplayStatus(match: Pick<MatchDto, 'status' | 'kickoffAt'>, now = Date.now()): MatchDisplayStatus {
  const kickoff = new Date(match.kickoffAt).getTime();
  if (match.status === 'Scheduled' && kickoff <= now) return 'AwaitingResult';
  if (match.status === 'InProgress' && kickoff + MATCH_LENGTH_MS <= now) return 'AwaitingResult';
  return match.status;
}

export const matchDisplayLabels: Record<MatchDisplayStatus, string> = { ...matchStatusLabels, AwaitingResult: 'Sin resultado' };

export const awaitingResultHint = 'Ya se ha jugado: el resultado aparecerá en cuanto llegue de futbolasturiano.es.';

/**
 * El partido que toca: el que se está jugando o, si no, el siguiente por fecha (no por jornada: un aplazado de una
 * jornada anterior puede jugarse más tarde). Los aplazados sin fecha nueva no cuentan.
 */
export function nextMatchOf<T>(items: T[], matchOf: (item: T) => Pick<MatchDto, 'status' | 'kickoffAt'>): T | null {
  return items
    .filter((item) => ['Scheduled', 'InProgress'].includes(matchDisplayStatus(matchOf(item))))
    .sort((a, b) => new Date(matchOf(a).kickoffAt).getTime() - new Date(matchOf(b).kickoffAt).getTime())[0] ?? null;
}

export type Outcome = 'win' | 'draw' | 'loss' | null;

/** Resultado del partido desde el punto de vista de un equipo. */
export function outcomeFor(match: MatchDto, teamId: string): Outcome {
  if (match.status !== 'Played' || match.homeGoals === null || match.awayGoals === null) return null;
  const isHome = match.homeTeam.id === teamId;
  const goalsFor = isHome ? match.homeGoals : match.awayGoals;
  const goalsAgainst = isHome ? match.awayGoals : match.homeGoals;
  return goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss';
}

export const outcomeLabels: Record<Exclude<Outcome, null>, string> = { win: 'V', draw: 'E', loss: 'D' };

/** Tono de la etiqueta V/E/D: los colores del resultado (win, draw y loss), gris si aún no se ha jugado. */
export type OutcomeTone = Exclude<Outcome, null> | 'slate';

export const outcomeTone = (outcome: Outcome): OutcomeTone => outcome ?? 'slate';

/** Rival de un partido para un equipo; siempre "vs Rival" (la localía se indica aparte). */
export function opponentLabel(match: MatchDto, teamId: string): string {
  return `vs ${match.homeTeam.id === teamId ? match.awayTeam.name : match.homeTeam.name}`;
}

export const scoreLabel = (match: MatchDto) =>
  match.homeGoals === null || match.awayGoals === null ? null : `${match.homeGoals} - ${match.awayGoals}`;
