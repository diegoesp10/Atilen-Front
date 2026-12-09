import type { MatchStatus, Position, SquadVisibility } from './common';
import type { MatchPassRequestStatus } from './passes';
import type { SquadPlayerDto, TeamMatchStatsDto } from './squads';

// --- Partidos / actas ---

export interface TeamRefDto {
  id: string;
  name: string;
  shortName: string;
  crestUrl: string | null;
}

export interface MatchDto {
  id: string;
  seasonId: string;
  matchday: number;
  kickoffAt: string;
  status: MatchStatus;
  homeTeam: TeamRefDto;
  awayTeam: TeamRefDto;
  homeGoals: number | null;
  awayGoals: number | null;
  venue: string | null;
  /**
   * Solo en las listas de partidos (jornada de la liga, partidos del equipo y de la plantilla), en la agenda y en el acta
   * interna: el acta oficial ya está publicada pero el árbitro aún no la ha cerrado. null donde no se mira.
   */
  officialSheetProvisional?: boolean | null;
}

export interface PerformanceStats {
  started: boolean;
  minutesPlayed: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  keyPasses: number;
  tackles: number;
  interceptions: number;
  saves: number;
  yellowCards: number;
  redCard: boolean;
  notes: string | null;
  /** Faltas cometidas. */
  fouls?: number;
  /** Pérdidas de balón. */
  ballLosses?: number;
  /** Recuperaciones de balón. */
  recoveries?: number;
  /** Pases completados (no más que los intentados). */
  passesCompleted?: number;
  passesAttempted?: number;
  /** Despejes. */
  clearances?: number;
}

export interface PerformanceDto extends PerformanceStats {
  id: string;
  /** Nota calculada con los datos del acta (3,0-10,0); null si no llegó a jugar. */
  rating: number | null;
  matchId: string;
  squadId: string;
  squadPlayerId: string;
  playerName: string;
  position: Position | null;
  /** Dorsal con el que jugó: el del acta oficial del partido si ya está, si no el de su ficha. */
  shirtNumber: number | null;
  /** Dorsal de este partido según el acta oficial (null si aún no está o no sale en ella). No se escribe a mano. */
  matchShirtNumber: number | null;
  teamId: string;
  updatedAt: string;
  playerPhotoUrl?: string | null;
  /** Las acciones las puso el vídeo y aún no cuentan en la nota: el cuerpo técnico las hace suyas al guardar el acta. */
  actionsFromVideo?: boolean;
  /** Goles que encajó el equipo con él en el campo, según el acta oficial cerrada; null si no se sabe. */
  goalsConcededOnPitch?: number | null;
}

/** Acta de una plantilla en un partido; si no es visible para el usuario llega sin líneas. */
export interface MatchSquadSheetDto {
  squadId: string;
  teamId: string;
  teamName: string;
  /** Public: acepta solicitudes de acceso a cada partido; nada se ve sin un pase. */
  visibility: SquadVisibility;
  visible: boolean;
  /** Es de dentro (club, cuerpo técnico, jugadores o administrador): puede abrir la plantilla y el comparador. */
  insider: boolean;
  /** Las líneas del acta, con todos sus datos; las notas del técnico, solo para el club, su cuerpo técnico y el administrador (cada jugador, la suya). */
  entries: PerformanceDto[];
  /** Para los de fuera: lo que le abren sus pases y cómo pedir el acceso; null para los de dentro. */
  access: MatchSheetAccessDto | null;
  /** Datos del equipo en el partido para quien ve el acta, si están apuntados; con un pase, sin sus notas. */
  teamStats?: TeamMatchStatsDto | null;
}

export interface MatchSheetAccessDto {
  sheetPass: boolean;
  videoPass: boolean;
  downloadPass: boolean;
  /** Plantilla pública de un club con licencia y partido jugado: se puede solicitar. */
  canRequest: boolean;
  hasVideo: boolean;
  sheetPriceCents: number;
  videoPriceCents: number;
  currency: string;
  /** Última solicitud de quien mira para este partido. */
  requestStatus: MatchPassRequestStatus | null;
  /** Pase aprobado para quien mira y todavía sin canjear. */
  readyPassCode: string | null;
  readyPassPriceCents: number | null;
}

export interface MatchDetailDto {
  match: MatchDto;
  competitionName: string | null;
  seasonLabel: string | null;
  sheets: MatchSquadSheetDto[];
  /** Equipo del partido que gestiona quien mira (su club o su cuerpo técnico vigente): lo ve como el cuerpo técnico. */
  managedTeamId: string | null;
  /** Plantilla de ese equipo en la temporada del partido; null si el club todavía no la ha abierto. */
  managedSquadId: string | null;
}

// --- Sugerencias de los jugadores sobre su línea del acta ---

export type SuggestionStatus = 'Pending' | 'Approved' | 'Declined';

export interface SuggestedStatsDto {
  started: boolean;
  minutesPlayed: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  keyPasses: number;
  tackles: number;
  interceptions: number;
  saves: number;
  yellowCards: number;
  redCard: boolean;
}

export interface SuggestionDto {
  id: string;
  squadId: string;
  player: SquadPlayerDto;
  match: MatchDto;
  /** Línea que propone el jugador. */
  proposed: SuggestedStatsDto;
  /** Línea actual del acta; null si propone una entrada nueva. */
  current: PerformanceDto | null;
  message: string | null;
  status: SuggestionStatus;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  resolutionNote: string | null;
}

export interface SuggestPerformanceRequest extends SuggestedStatsDto {
  matchId: string;
  message: string | null;
}

export interface ResolveSuggestionRequest {
  approve: boolean;
  note: string | null;
}

export interface PerformanceWithMatchDto {
  performance: PerformanceDto;
  match: MatchDto;
}
