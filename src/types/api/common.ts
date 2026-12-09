// --- Valores que comparten varios temas ---

export type AccountType = 'Player' | 'Coach' | 'Club';
export type AppointmentStatus = 'Pending' | 'Active' | 'Expired' | 'Revoked';
export type MatchSide = 'Home' | 'Away';
/** Provisional: alineaciones publicadas, pero el árbitro aún no ha cerrado el acta (sin goles, cambios, tarjetas ni minutos). */
export type OfficialSheetAvailability = 'NotPlayed' | 'Pending' | 'Available' | 'Unavailable' | 'Fetching' | 'Provisional';
export type OfficialEventType = 'Goal' | 'PenaltyGoal' | 'OwnGoal' | 'YellowCard' | 'SecondYellow' | 'RedCard' | 'Substitution';
/**
 * Locked: plantilla pública, se puede pedir acceso al club. Owner: es de la plantilla (club, cuerpo técnico, jugadores).
 * Pass: lo abre un pase del partido. Admin: el administrador, para el mantenimiento de la web.
 */
export type VideoAccessLevel = 'None' | 'Locked' | 'Owner' | 'Pass' | 'Admin';
/** El partido se sube entero o en dos partes, nunca mezclado. */
export type VideoPart = 'Full' | 'FirstHalf' | 'SecondHalf';
export type Position = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';
export type MatchStatus = 'Scheduled' | 'InProgress' | 'Played' | 'Postponed' | 'Cancelled';
export type CompetitionLevel = 'Professional' | 'National' | 'Regional' | 'Cup' | 'Youth' | 'Other';
export type SquadVisibility = 'Private' | 'Public';
export type StaffRole = 'HeadCoach' | 'AssistantCoach' | 'Delegate' | 'Physio' | 'Analyst' | 'Other';
export type SquadPlayerStatus = 'Active' | 'Left';

/** De dónde salió una ficha de la plantilla: a mano, con la plantilla publicada al abrirla o de la federación de su comunidad. */
export type SquadPlayerSource = 'Manual' | 'PublishedRoster' | 'Federation';
export type MatchOutcome = 'NotPlayed' | 'Win' | 'Draw' | 'Loss';

export interface ProblemDetails {
  /** Código de error del catálogo (p. ej. license.required). */
  code?: string;
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}
