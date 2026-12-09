import type { SquadSummaryDto } from './accounts';
import type { MatchSide, OfficialEventType, OfficialSheetAvailability } from './common';
import type { MatchDto, PerformanceDto } from './matches';
import type { OfficialRole } from './referees';
import type { SquadPlayerDto } from './squads';

// --- Acta oficial (federación) y comparador ---

export interface OfficialLineDto {
  id: string;
  shirtNumber: number | null;
  fullName: string;
  started: boolean;
  played: boolean;
  minuteIn: number | null;
  minuteOut: number | null;
  minutesPlayed: number;
  goals: number;
  penaltyGoals: number;
  ownGoals: number;
  yellowCards: number;
  redCard: boolean;
}

export interface OfficialTeamSheetDto {
  side: MatchSide;
  teamName: string;
  teamId: string | null;
  goals: number | null;
  starters: OfficialLineDto[];
  bench: OfficialLineDto[];
  /** Cuerpo técnico que firma el acta (entrenador, segundo, delegados...). */
  staff?: OfficialStaffDto[] | null;
}

export type OfficialStaffRole =
  | 'HeadCoach' | 'AssistantCoach' | 'GoalkeeperCoach' | 'FitnessCoach' | 'TeamDelegate' | 'FieldDelegate'
  | 'Physio' | 'Medical' | 'KitManager' | 'Other';

export interface OfficialStaffDto {
  role: OfficialStaffRole;
  /** Tal y como lo escribe el acta («Entrenador», «2º Entrenador», «Delegado de campo»...). */
  roleLabel: string;
  /** «APELLIDOS, NOMBRE», como en el acta. */
  fullName: string;
  /** Su perfil en Atilen, si tiene un nombramiento del club con ese nombre. */
  coachId?: string | null;
  /** Amarillas que le enseñó el árbitro en el partido (0 a 2). */
  yellowCards?: number;
  /** Expulsado: roja directa o doble amarilla. */
  redCard?: boolean;
}

export interface OfficialEventDto {
  side: MatchSide;
  type: OfficialEventType;
  minute: number;
  extraMinute: number | null;
  playerName: string;
  relatedPlayerName: string | null;
}

export interface OfficialSheetDto {
  matchId: string;
  status: OfficialSheetAvailability;
  provider: string | null;
  sheetCode: string | null;
  sourceUrl: string | null;
  checkedAt: string | null;
  fetchedAt: string | null;
  /** Equipo arbitral: el que pitó (o, sin leerlo aún, el árbitro que trae el acta) o, en un partido por jugar, el designado; null si no se sabe nada. */
  referees: SheetRefereesDto | null;
  message: string | null;
  home: OfficialTeamSheetDto | null;
  away: OfficialTeamSheetDto | null;
  events: OfficialEventDto[];
  /** Solo con el acta sin cerrar por el árbitro (Provisional): desde cuándo toca volver a pedirla (última consulta + 6 h). */
  nextCheckAt?: string | null;
}

/** Equipo arbitral del acta pública. */
export interface SheetRefereesDto {
  /** Partido por jugar: los designados por la federación, que pueden cambiar hasta el día del partido (vacío: aún sin designar). */
  designated: boolean;
  /** Por función: árbitro, asistentes y cuarto árbitro. */
  officials: SheetOfficialDto[];
}

export interface SheetOfficialDto {
  role: OfficialRole;
  name: string;
  /** Su ficha de árbitro; null si solo se sabe el nombre que trae el acta. */
  refereeId: string | null;
}

/** Campo en el que difieren las dos actas. */
export interface SheetDifferenceDto {
  field: 'played' | 'started' | 'minutes' | 'goals' | 'yellowCards' | 'redCard';
  coach: string | null;
  official: string | null;
}

export interface SheetComparisonRowDto {
  player: SquadPlayerDto;
  coach: PerformanceDto | null;
  official: OfficialLineDto | null;
  differences: SheetDifferenceDto[];
}

export interface SheetComparisonSummaryDto {
  coachLines: number;
  officialLines: number;
  matched: number;
  rowsWithDifferences: number;
  differences: number;
}

export interface SheetComparisonDto {
  squad: SquadSummaryDto;
  match: MatchDto;
  side: MatchSide;
  canEdit: boolean;
  official: OfficialSheetDto;
  rows: SheetComparisonRowDto[];
  unmatchedOfficial: OfficialLineDto[];
  summary: SheetComparisonSummaryDto;
}
