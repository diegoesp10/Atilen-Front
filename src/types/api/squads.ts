import type { InjuryBriefDto, SuspensionBriefDto } from '../trainings';
import type { SquadSummaryDto } from './accounts';
import type { Position, SquadPlayerSource, SquadPlayerStatus, StaffRole } from './common';
import type { InjuryDto } from './injuries';
import type { MatchDto, PerformanceDto, PerformanceStats } from './matches';
import type { IndividualStatsDto, TeamImpactDto } from './stats';

// --- Plantillas ---

export interface SquadStaffDto {
  coachId: string;
  displayName: string;
  role: StaffRole;
  joinedAt: string;
  /** Último día del nombramiento del club. */
  validUntil: string | null;
  /** Foto que ha subido el propio técnico; null si no tiene. */
  photoUrl?: string | null;
}

/** Ficha de un jugador dentro de la plantilla (de la federación, de la plantilla publicada o añadida a mano). */
export interface SquadPlayerDto {
  id: string;
  fullName: string;
  position: Position | null;
  shirtNumber: number | null;
  source: SquadPlayerSource;
  linked: boolean;
  linkedPlayerName: string | null;
  status: SquadPlayerStatus;
  /** Lesión abierta; solo la ven el cuerpo técnico y los jugadores vinculados. */
  injury: InjuryDto | null;
  /** Código personal pendiente; solo lo reciben el club y el cuerpo técnico. */
  inviteCode: string | null;
  /** Foto de la ficha publicada por el club, si la ha subido. */
  photoUrl: string | null;
  /** Día (YYYY-MM-DD) en que causó baja; null si sigue en la plantilla. */
  leftOn?: string | null;
}

export interface SquadDetailDto {
  summary: SquadSummaryDto;
  canInvitePlayers: boolean;
  canManage: boolean;
  staff: SquadStaffDto[];
  /** Los que están en la plantilla: solo con ellos se convoca, se entrena y se hacen actas. */
  players: SquadPlayerDto[];
  /** Los que estuvieron y causaron baja (leftOn), los últimos primero: se consultan, pero no entran en nada nuevo. */
  leftPlayers?: SquadPlayerDto[];
  /** A cuántos se convoca siempre; null: se pregunta en cada convocatoria. */
  callUpSize?: number | null;
  /** Quien mira ve todo lo del cuerpo técnico (agenda, convocatorias, lesiones, notas): el cuerpo técnico o, solo para consultar, el club. Cambiar algo es canManage. */
  canSupervise?: boolean;
  /** Huella de lo que se ve en la página de la plantilla (fichas, cuerpo técnico, ajustes, lesiones, actas): la misma que da /stamp mientras no cambie nada. */
  stamp?: string | null;
}

/** Solo la huella de la plantilla, para seguir su página en directo. */
export interface SquadStampDto {
  stamp: string;
}

export interface SquadPlayerRequest {
  fullName: string;
  position: Position | null;
  shirtNumber: number | null;
}

export interface JoinSquadAsPlayerRequest {
  inviteCode: string;
}

export interface SquadInviteDto {
  squadId: string;
  teamName: string;
  competitionName: string;
  seasonLabel: string;
  player: SquadPlayerDto;
  teamId: string;
  teamCrestUrl: string | null;
}

export interface SquadMatchDto {
  match: MatchDto;
  entriesRecorded: number;
}

export interface MatchSheetEntryDto {
  player: SquadPlayerDto;
  performance: PerformanceDto | null;
  /** Va en la convocatoria del partido (solo para el club y el cuerpo técnico). */
  calledUp?: boolean;
  /** Estaba sancionado para este partido: no puede salir como que jugó (la línea que ya tuviera se conserva). */
  suspended?: boolean;
  suspension?: SuspensionBriefDto | null;
  /** Su dorsal en este partido según el acta oficial; null si aún no está o no sale en ella. No se cambia a mano. */
  officialShirtNumber?: number | null;
  /**
   * Solo para quien escribe el acta y con el acta oficial cerrada: su titularidad, minutos, goles y tarjetas según la
   * federación, para precargar su línea; null si no jugó o no sale en ella.
   */
  official?: MatchSheetOfficialLineDto | null;
  /** Versión de su línea («0» si no tiene): se devuelve como baseVersion al guardarla, para no pisar lo que otro guarde mientras tanto. */
  version?: string;
}

/** Lo que dice el acta oficial cerrada de un jugador, en los términos del acta interna (goles con los de penalti; con dos amarillas, la roja). */
export interface MatchSheetOfficialLineDto {
  started: boolean;
  /** 1-120: quien entra en el descuento cuenta 1. */
  minutesPlayed: number;
  goals: number;
  yellowCards: number;
  redCard: boolean;
}

/** Jugó en nuestro lado según el acta oficial y no se ha cruzado con ninguna ficha de la plantilla. */
export interface OfficialUnmatchedPlayerDto {
  fullName: string;
  shirtNumber: number | null;
  started: boolean;
  minutesPlayed: number;
  goals: number;
}

export interface MatchSheetDto {
  squad: SquadSummaryDto;
  match: MatchDto;
  canEdit: boolean;
  entries: MatchSheetEntryDto[];
  /** Datos del equipo en el partido; null si el cuerpo técnico no los ha apuntado. */
  teamStats?: TeamMatchStatsDto | null;
  /** El partido tiene convocatoria con algún convocado: el acta se prepara con esos jugadores. */
  hasCallUp?: boolean;
  /** Ya está el acta oficial del partido: de ella salen los dorsales (sin ella no hay). */
  officialSheet?: boolean;
  /** Es el próximo partido del equipo y su convocatoria todavía no se ha enviado (solo para el club y el cuerpo técnico). */
  callUpDue?: boolean;
  /** Solo para quien escribe el acta y con el acta oficial cerrada: los que jugaron según ella y no tienen ficha en la plantilla. */
  officialUnmatched?: OfficialUnmatchedPlayerDto[] | null;
  /**
   * Solo para el cuerpo técnico, con el partido por empezar: cuándo se abre el acta interna (la hora del partido). Hasta
   * entonces `canEdit` es false, pero se puede preparar para el campo y se abre sola a esa hora, también sin conexión.
   */
  opensAt?: string | null;
}

/** Datos colectivos del partido que no trae el acta pública; «for» es el equipo de la plantilla y «against» el rival. */
export interface TeamMatchStatsInput {
  possessionPct: number | null;
  cornersFor: number;
  cornersAgainst: number;
  shotsFor: number;
  shotsAgainst: number;
  shotsOnTargetFor: number;
  shotsOnTargetAgainst: number;
  offsidesFor: number;
  offsidesAgainst: number;
  foulsCommitted: number;
  foulsReceived: number;
  setPieceGoalsFor: number;
  setPieceGoalsAgainst: number;
  /** Penaltis a favor (lanzados por el equipo) y en contra. */
  penaltiesFor: number;
  penaltiesAgainst: number;
  /** Goles de penalti: son parte de los goles a balón parado. */
  penaltyGoalsFor: number;
  penaltyGoalsAgainst: number;
  throwInsFor: number;
  throwInsAgainst: number;
  goalKicksFor: number;
  goalKicksAgainst: number;
  notes: string | null;
  /** La versión que se leyó (version del DTO; «0» si aún no había): si otro los guarda mientras tanto, 409 team_stats.changed_meanwhile. */
  baseVersion?: string | null;
}

export interface TeamMatchStatsDto extends TeamMatchStatsInput {
  /** Versión de estos datos: se devuelve como baseVersion al guardarlos. */
  version?: string;
  updatedAt: string;
  /** Con qué analizador del vídeo salieron (nombre y versión, p. ej. «Ojeador 1.0.0»); null si se apuntaron a mano. */
  videoAnalyzer: string | null;
  /** Cuándo se volcaron del vídeo; si updatedAt es posterior, se retocaron a mano después. */
  fromVideoAt: string | null;
}

/** Medias por partido con datos apuntados (la posesión, sobre los partidos en que se apuntó). */
export interface TeamStatsAveragesDto {
  possessionPct: number | null;
  cornersFor: number;
  cornersAgainst: number;
  shotsFor: number;
  shotsAgainst: number;
  shotsOnTargetFor: number;
  shotsOnTargetAgainst: number;
  offsidesFor: number;
  offsidesAgainst: number;
  foulsCommitted: number;
  foulsReceived: number;
  setPieceGoalsFor: number;
  setPieceGoalsAgainst: number;
  penaltiesFor: number;
  penaltiesAgainst: number;
  penaltyGoalsFor: number;
  penaltyGoalsAgainst: number;
  throwInsFor: number;
  throwInsAgainst: number;
  goalKicksFor: number;
  goalKicksAgainst: number;
}

export interface SquadTeamStatsDto {
  matchesRecorded: number;
  averages: TeamStatsAveragesDto | null;
  /** leg: 1 = ida y 2 = vuelta contra ese rival, por el orden de las jornadas (tengan datos o no); null si no es ninguna. */
  matches: { match: MatchDto; stats: TeamMatchStatsDto; leg: 1 | 2 | null }[];
}

/** Línea del acta tal y como se envía: con played = false se borra la línea si existía. El dorsal no va: es el del acta oficial. */
export interface MatchSheetEntryInput extends PerformanceStats {
  squadPlayerId: string;
  played: boolean;
  /** La versión de su línea que se leyó con el acta: si otro la ha guardado mientras tanto, 409 sheet.changed_meanwhile y no se guarda nada. */
  baseVersion?: string | null;
}

export interface SquadPlayerStatsDto {
  player: SquadPlayerDto;
  stats: IndividualStatsDto;
  impact: TeamImpactDto;
}

/** Temporada de cada jugador: acta interna si existe; si no, la oficial (sin asistencias, faltas ni nota). */
export interface SquadSeasonRowDto {
  player: SquadPlayerDto;
  matches: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  fouls: number;
  averageRating: number | null;
  fromInternal: number;
  fromOfficial: number;
  /** Sigue lesionado hoy; solo para quien es de la plantilla (club, cuerpo técnico, jugadores vinculados) y el administrador. */
  injured?: boolean;
  /** Su lesión abierta; null si no lo está o si quien mira no puede ver el detalle (un compañero). */
  injury?: InjuryBriefDto | null;
}

export interface SquadSeasonTableDto {
  squad: SquadSummaryDto;
  teamMatchesPlayed: number;
  internalSheets: number;
  officialSheets: number;
  rows: SquadSeasonRowDto[];
}

/** Cómo llega alguien al próximo partido de liga: amarillas del ciclo y, si no puede estar, el porqué. */
export interface DisciplineDto {
  /** Amarillas del ciclo antes de ese partido (con la quinta se pierde el siguiente). */
  cycleYellows: number;
  /** Si no puede jugar ni entrar en la convocatoria (o, en el cuerpo técnico, estar en el banquillo); null si puede. */
  suspension: SuspensionBriefDto | null;
  /** Cuatro amarillas del ciclo y ninguna sanción: con una más se pierde el siguiente. */
  warned: boolean;
}

/** Tarjetas de la temporada de alguien del cuerpo técnico en las actas oficiales cerradas y cómo llega al próximo partido. */
export interface StaffDisciplineDto {
  yellowCards: number;
  redCards: number;
  next: DisciplineDto;
}

export interface SquadDisciplineDto {
  /** El próximo partido de liga del equipo, al que se refiere todo; null si no queda ninguno. */
  nextMatchId: string | null;
  nextMatchKickoffAt: string | null;
  nextMatchday: number | null;
  /** Solo los apercibidos o sancionados para ese partido. */
  players: { squadPlayerId: string; next: DisciplineDto }[];
  /** El cuerpo técnico de la plantilla que figura en las actas oficiales, con sus tarjetas. */
  staff: { coachId: string; discipline: StaffDisciplineDto }[];
  /** Las amarillas del ciclo con que llega cada jugador a ese partido y por qué; quien no ha visto ninguna no sale. */
  cycles: PlayerYellowCycleDto[];
}

/** Las amarillas del ciclo de un jugador antes del próximo partido, con lo que explica que no sean todas las de la temporada. */
export interface PlayerYellowCycleDto {
  squadPlayerId: string;
  /** De 0 a 4: con 4 está apercibido. */
  inCycle: number;
  /** La jornada de cada amarilla del ciclo, en orden (una por amarilla). */
  cycleMatchdays: number[];
  /** Jornadas en que cumplió ciclo (la 5.ª amarilla, la 10.ª…): después se empieza de cero. */
  completedAt: number[];
  /** Jornadas en que le expulsaron por doble amarilla: esas dos amarillas no cuentan para el ciclo. */
  secondYellowMatchdays: number[];
}

export interface SquadStatsDto {
  squad: SquadSummaryDto;
  teamMatchesPlayed: number;
  matchesRecorded: number;
  players: SquadPlayerStatsDto[];
}
