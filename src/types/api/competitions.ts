import type { ClubSocialLinksDto } from './clubs';
import type { CompetitionLevel, Position, SquadVisibility, StaffRole } from './common';
import type { MatchDto, PerformanceDto } from './matches';
import type { OfficialLineDto, OfficialStaffRole } from './officialSheets';
import type { LeagueZoneDto } from './predictor';
import type { StaffDisciplineDto } from './squads';

// --- Competiciones / equipos ---

export type TerritoryKind = 'National' | 'Regional';

/** Ámbito de una liga: quién la organiza, la federación española (Nacional) o la de una comunidad (Asturias…). */
export interface TerritoryDto {
  id: string;
  name: string;
  kind: TerritoryKind;
}

export interface CompetitionDto {
  id: string;
  name: string;
  category: string;
  level: CompetitionLevel;
  tier: number;
  group: string | null;
  /** Dónde se juega (la 3ª RFEF · Grupo 2 es nacional y asturiana). */
  region: string;
  territory: TerritoryDto;
  sortOrder: number;
  /** Temporada de la liga dentro de la temporada elegida. */
  seasonId: string | null;
  seasonLabel: string | null;
  teamsCount: number;
}

export interface SeasonDto {
  id: string;
  label: string;
  competitionId: string;
  competitionName: string;
  level: CompetitionLevel;
  region: string;
  startsOn: string;
  endsOn: string;
}

export interface StandingDto {
  position: number;
  teamId: string;
  teamName: string;
  teamShortName: string;
  crestUrl: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface TeamSummaryDto {
  id: string;
  name: string;
  shortName: string;
  crestUrl: string | null;
  competitionId: string;
  competitionName: string;
  position: number | null;
  played: number | null;
  points: number | null;
  /** Desde cuándo está verificado el club del equipo en Atilen; null si no lo está. */
  clubVerifiedAt?: string | null;
}

/** Jugador de la plantilla según el proveedor externo. */
export interface RosterEntryDto {
  id: string;
  fullName: string;
  position: Position | null;
  /** Añadida o corregida por el club: el proveedor ya no la sobrescribe. */
  managedByClub: boolean;
  /** Foto subida por el club (ruta relativa a la API con versión); null si no hay. */
  photoUrl: string | null;
  /** Totales de la temporada según las actas oficiales; null si aún no aparece en ninguna. */
  stats: RosterEntryStatsDto | null;
  /** Dorsales que ha llevado según las actas oficiales, del más usado al menos. La ficha no tiene un dorsal fijo. */
  shirtNumbers: ShirtNumberUsageDto[];
  /** Desde cuándo está verificada la cuenta del jugador de esta ficha; null si no tiene cuenta o no la ha verificado. */
  verifiedAt?: string | null;
}

/** Un dorsal y cuánto lo ha llevado un jugador: el de cada partido sale de su acta. */
export interface ShirtNumberUsageDto {
  number: number;
  /** Partidos en los que consta con este dorsal (titular o suplente). */
  matches: number;
  /** Porcentaje sobre sus partidos con dorsal conocido (0-100; entre todos suman 100). */
  percentage: number;
}

export interface RosterEntryStatsDto {
  appearances: number;
  started: number;
  minutesPlayed: number;
  goals: number;
  yellowCards: number;
  redCards: number;
}

export interface RosterOfficialAppearanceDto {
  match: MatchDto;
  home: boolean;
  line: OfficialLineDto;
}

export interface RosterInternalAppearanceDto {
  match: MatchDto;
  home: boolean;
  performance: PerformanceDto;
}

export interface RosterInternalStatsDto {
  appearances: number;
  started: number;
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
  redCards: number;
  averageRating: number | null;
  fouls?: number;
  recoveries?: number;
  clearances?: number;
  passesCompleted?: number;
  passesAttempted?: number;
}

/** Ficha de un jugador de la plantilla con sus actas oficiales y las de Atilen (vista del club). */
export interface RosterEntryDetailDto {
  entry: RosterEntryDto;
  official: RosterOfficialAppearanceDto[];
  internal: RosterInternalAppearanceDto[];
  internalStats: RosterInternalStatsDto | null;
  /** El cuerpo técnico lleva la plantilla en Atilen y este jugador está en ella. */
  hasSquad: boolean;
  /** Partidos que ha jugado ya el equipo en la temporada. */
  teamMatchesPlayed?: number;
}

/** Ficha de un jugador para cualquier cuenta con sesión; el perfil completo solo si es de su club o lo ha hecho público. */
export interface PlayerCardDto {
  entry: RosterEntryDto;
  team: { id: string; name: string; shortName: string; crestUrl: string | null; competitionName: string | null; seasonLabel: string | null };
  official: RosterOfficialAppearanceDto[];
  hasAccount: boolean;
  profilePublic: boolean;
  /** Quien mira ve el perfil completo (actas de Atilen). */
  extended: boolean;
  internal: RosterInternalAppearanceDto[];
  internalStats: RosterInternalStatsDto | null;
  /** Perfil interno en la plantilla, para su club y su plantilla. */
  internalProfileLink: string | null;
  isMe: boolean;
  /** Partidos que ha jugado ya el equipo en la temporada, para comparar con los suyos. */
  teamMatchesPlayed?: number;
  /** Desde cuándo está verificada su cuenta; null si no tiene o no la ha verificado. */
  verifiedAt?: string | null;
}

export interface RosterEntryRequest {
  fullName: string;
  position: Position | null;
}

/** Plantilla gestionada en Atilen para el equipo en la temporada actual, si existe. */
export interface TeamSquadDto {
  squadId: string;
  visibility: SquadVisibility;
  playersCount: number;
  staffCount: number;
  canView: boolean;
  isMine: boolean;
}

export interface TeamDetailDto {
  id: string;
  name: string;
  shortName: string;
  crestUrl: string | null;
  season: SeasonDto;
  standing: StandingDto | null;
  rosterPublished: boolean;
  roster: RosterEntryDto[];
  squad: TeamSquadDto | null;
  /** Ficha del club según la federación (sede, campo, equipación); null si no se ha localizado. */
  profile: TeamProfileDto | null;
  /** Página del equipo en la federación. */
  officialUrl: string | null;
  /** Cuerpo técnico de la temporada según las actas oficiales (público). */
  staff?: TeamStaffDto | null;
  /** Página del equipo en futbolasturiano.es, que facilita calendario, resultados y plantilla. */
  sourceUrl?: string | null;
  /** Desde cuándo está verificado el club del equipo en Atilen; null si no lo está. */
  clubVerifiedAt?: string | null;
  /** La web y las redes sociales que ha puesto el club del equipo; null si no tiene cuenta o no ha puesto ninguna. */
  clubSocialLinks?: ClubSocialLinksDto | null;
}

export interface TeamStaffDto {
  /** Actas de la temporada que traen el cuerpo técnico del equipo. */
  sheets: number;
  /** Los actuales primero, del entrenador al encargado de material. */
  members: TeamStaffMemberDto[];
}

export interface TeamStaffMemberDto {
  name: string;
  /** Función con la que más figura en las actas, como la escribe la federación; null si solo está nombrado en la app. */
  officialRoleLabel: string | null;
  officialRole: OfficialStaffRole | null;
  /** Función en el cuerpo técnico de la app si el club lo ha nombrado. */
  role: StaffRole | null;
  appearances: number;
  lastSeen: string | null;
  /** false si ya no figura en las últimas actas y no tiene un nombramiento vigente. */
  current: boolean;
  /** Su perfil en la app (solo a cuentas con sesión). */
  coachId: string | null;
  /** Si ya tiene perfil en la app; si no, sale con el nombre del acta oficial. */
  hasProfile: boolean;
  /** Desde cuándo tiene la cuenta verificada; null si no tiene perfil o no la ha verificado. */
  verifiedAt?: string | null;
  /** Sus tarjetas de la temporada y cómo llega al próximo partido; null si solo está nombrado en la app. */
  discipline?: StaffDisciplineDto | null;
}

export interface TeamProfileDto {
  officialName: string | null;
  locality: string | null;
  province: string | null;
  address: string | null;
  postalCode: string | null;
  website: string | null;
  ground: string | null;
  groundSurface: string | null;
  groundAddress: string | null;
  groundLocality: string | null;
  shirtColor: string | null;
  shortsColor: string | null;
  socksColor: string | null;
  /** Medidas del terreno de juego en metros; las apunta el club del equipo (null si no lo ha hecho). */
  pitchLengthM?: number | null;
  pitchWidthM?: number | null;
}

/** Resumen de una jornada de la temporada (fechas y partidos jugados). */
export interface MatchdaySummaryDto {
  number: number;
  startsAt: string;
  endsAt: string;
  /** Fecha central de la jornada (mediana de sus partidos). */
  referenceAt: string;
  matches: number;
  played: number;
}

/** Partidos de una jornada de una liga, con la jornada en curso y el resto de jornadas para navegar. */
export interface CompetitionMatchdayDto {
  competitionId: string;
  competitionName: string;
  /** null si la competición aún no tiene temporada en curso. */
  season: SeasonDto | null;
  matchday: number | null;
  currentMatchday: number | null;
  matchdays: MatchdaySummaryDto[];
  matches: MatchDto[];
  /** Explicación cuando no hay partidos (temporada nueva o sin calendario). */
  notice: string | null;
}

export interface LeagueTableDto {
  season: SeasonDto | null;
  standings: StandingDto[];
  /** Explicación cuando no hay clasificación (temporada nueva o sin partidos). */
  notice: string | null;
  /** Puestos destacados (ascenso, promoción, descenso) con su nombre y color. */
  zones?: LeagueZoneDto[] | null;
}

/** Temporada de la app (2026/2027...): el dato padre del que cuelga todo lo demás. */
export interface SeasonYearDto {
  id: string;
  label: string;
  startsOn: string;
  endsOn: string;
  isCurrent: boolean;
}
