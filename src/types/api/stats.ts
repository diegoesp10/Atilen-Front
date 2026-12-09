import type { PlayerDto, SquadSummaryDto } from './accounts';
import type { MatchOutcome, Position } from './common';
import type { SeasonDto, ShirtNumberUsageDto } from './competitions';
import type { MatchDto, PerformanceDto, PerformanceWithMatchDto } from './matches';
import type { OfficialLineDto } from './officialSheets';
import type { SquadPlayerDto } from './squads';

// --- Estadísticas ---

export interface IndividualStatsDto {
  matchesLogged: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  goalContributions: number;
  shots: number;
  shotsOnTarget: number;
  keyPasses: number;
  tackles: number;
  interceptions: number;
  saves: number;
  yellowCards: number;
  redCards: number;
  averageRating: number | null;
  goalsPer90: number | null;
  assistsPer90: number | null;
  goalContributionsPer90: number | null;
  shotAccuracyPct: number | null;
  fouls: number;
  ballLosses: number;
  recoveries: number;
  passesCompleted: number;
  passesAttempted: number;
  /** Pases completados sobre intentados; null sin pases apuntados. */
  passAccuracyPct: number | null;
  recoveriesPer90: number | null;
  clearances?: number;
}

export interface TeamImpactDto {
  teamId: string;
  teamMatchesPlayed: number;
  teamGoalsFor: number;
  teamGoalsAgainst: number;
  teamPoints: number;
  participationPct: number;
  goalSharePct: number | null;
  goalContributionSharePct: number | null;
  matchesWithPlayer: number;
  winsWithPlayer: number;
  drawsWithPlayer: number;
  lossesWithPlayer: number;
  pointsPerMatchWithPlayer: number | null;
  goalsForPerMatchWithPlayer: number | null;
  goalsAgainstPerMatchWithPlayer: number | null;
  matchesWithoutPlayer: number;
  pointsPerMatchWithoutPlayer: number | null;
  goalsForPerMatchWithoutPlayer: number | null;
  goalsAgainstPerMatchWithoutPlayer: number | null;
}

export interface LeagueComparisonDto {
  teamsCount: number;
  teamPosition: number | null;
  leagueAvgGoalsForPerMatch: number;
  leagueAvgGoalsAgainstPerMatch: number;
  leagueAvgPointsPerMatch: number;
  teamGoalsForPerMatch: number | null;
  teamGoalsAgainstPerMatch: number | null;
  teamPointsPerMatch: number | null;
  /** Fichas con minutos en actas visibles (plantillas públicas y la propia). */
  playersCompared: number;
  goalsPer90Percentile: number | null;
  assistsPer90Percentile: number | null;
  ratingPercentile: number | null;
  minutesPercentile: number | null;
}

export interface PlayerDashboardDto {
  player: PlayerDto;
  season: SeasonDto | null;
  individual: IndividualStatsDto;
  teamImpact: TeamImpactDto | null;
  league: LeagueComparisonDto | null;
  recentPerformances: PerformanceWithMatchDto[];
}

// --- Gráficos ---

/** Perfil por 90' (ejes del radar). */
export interface PlayerAxesDto {
  goalsPer90: number;
  assistsPer90: number;
  shotsOnTargetPer90: number;
  keyPassesPer90: number;
  tacklesPer90: number;
  interceptionsPer90: number;
  savesPer90: number;
  averageRating: number | null;
  participationPct: number;
}

/** Aportación de cada bloque a la nota (sobre la base de 6,0) y nota final. */
export interface RatingBreakdownDto {
  attack: number;
  creation: number;
  defense: number;
  goalkeeping: number;
  discipline: number;
  result: number;
  total: number;
}

export interface PlayerMatchPointDto {
  match: MatchDto;
  home: boolean;
  opponentName: string;
  opponentShortName: string;
  goalsFor: number | null;
  goalsAgainst: number | null;
  outcome: MatchOutcome;
  performance: PerformanceDto | null;
  rating: RatingBreakdownDto | null;
  /** Su línea en el acta oficial de la federación, si está descargada. */
  official: OfficialLineDto | null;
}

// --- El jugador frente a los de su puesto en la liga ---

/** per90: por cada 90 minutos; percent: acierto (%); rating: nota media; minutes: minutos jugados. */
export type LeagueMetricUnit = 'per90' | 'percent' | 'rating' | 'minutes';

export interface LeagueMetricDto {
  key: string;
  label: string;
  unit: LeagueMetricUnit;
  /** Cuanto menos, mejor (goles encajados). */
  lowerIsBetter: boolean;
  value: number | null;
  /** Media y mejor de los jugadores del puesto en la liga con los minutos mínimos. */
  average: number | null;
  best: number | null;
  /** P75 = mejor que el 75 %. */
  percentile: number | null;
  /** Su puesto entre `ranked` jugadores (1 = el mejor). */
  rank: number | null;
  ranked: number;
}

export interface LeagueMetricValueDto {
  key: string;
  value: number | null;
  percentile: number | null;
}

export interface LeaguePeerDto {
  squadPlayerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamCrestUrl: string | null;
  /** De la misma plantilla que el jugador comparado. */
  sameSquad: boolean;
  matches: number;
  minutes: number;
  values: LeagueMetricValueDto[];
}

export interface LeagueComparisonDto {
  squad: SquadSummaryDto;
  squadPlayerId: string;
  playerName: string;
  position: Position | null;
  /** El puesto con el que se compara; null: todos. */
  comparedAs: Position | null;
  matches: number;
  minutes: number;
  minMinutes: number;
  playersCompared: number;
  squadsCompared: number;
  metrics: LeagueMetricDto[];
  /** Sus compañeros del puesto y, de las plantillas abiertas a solicitudes, quien ha hecho público su perfil. */
  peers: LeaguePeerDto[];
}

export interface SquadPlayerProfileDto {
  squad: SquadSummaryDto;
  player: SquadPlayerDto;
  stats: IndividualStatsDto;
  impact: TeamImpactDto;
  profile: PlayerAxesDto;
  squadAverage: PlayerAxesDto;
  squadBest: PlayerAxesDto;
  matches: PlayerMatchPointDto[];
  /** Dorsales que ha llevado: en cada partido, el apuntado en el acta interna y, si no, el del acta oficial. */
  shirtNumbers: ShirtNumberUsageDto[];
  /** Desde cuándo está verificada la cuenta del jugador; null si no tiene o no la ha verificado. */
  verifiedAt?: string | null;
}

export interface SquadTimelinePointDto {
  match: MatchDto;
  home: boolean;
  opponentName: string;
  opponentShortName: string;
  goalsFor: number;
  goalsAgainst: number;
  outcome: MatchOutcome;
  points: number;
  cumulativePoints: number;
  sheetRecorded: boolean;
  playersUsed: number;
  averageRating: number | null;
  bestPlayerName: string | null;
  bestRating: number | null;
}

export interface SquadTimelineDto {
  squad: SquadSummaryDto;
  matches: SquadTimelinePointDto[];
}
