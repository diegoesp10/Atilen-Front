import type { JobDto } from './adminJobs';
import type { SeasonDto, TerritoryDto } from './competitions';
import type { TeamRefDto } from './matches';
import type { PreviewPick } from './matchPreview';

// --- Previsor de resultados (público) ---

export type LeagueZoneKind = 'Champion' | 'DirectPromotion' | 'PromotionPlayoff' | 'RelegationPlayoff' | 'Relegation' | 'Other';

/** Un puesto destacado de la clasificación tal como lo publica la web de la liga (color y leyenda). */
export interface LeagueZoneDto {
  position: number;
  kind: LeagueZoneKind;
  /** «Ascenso directo», «Promoción de ascenso», «Descenso»... */
  label: string;
  /** #rrggbb */
  color: string;
}

export interface LeagueZonesDto {
  /** Puestos que cuentan como ascenso o promoción. */
  promotion: number[];
  /** Puestos de descenso; vacío si la liga no tiene. */
  relegation: number[];
  teams: number;
  /** true si son las plazas que publica la web de la liga; false si son aproximadas. */
  published: boolean;
  places: LeagueZoneDto[];
}

export interface TeamPredictionDto {
  teamId: string;
  teamName: string;
  shortName: string;
  crestUrl: string | null;
  /** En la jornada elegida. */
  position: number;
  points: number;
  played: number;
  goalDifference: number;
  /** Probabilidades de 0 a 1. */
  champion: number;
  promotion: number;
  relegation: number;
  expectedPoints: number;
  expectedPosition: number;
  /** Probabilidad de acabar en cada puesto, del 1.º al último. */
  positionOdds: number[];
  attack: number;
  defense: number;
}

export interface LeaguePredictionDto {
  season: SeasonDto | null;
  matchday: number | null;
  matchdays: number[];
  totalMatchdays: number;
  knownMatches: number;
  simulatedMatches: number;
  simulations: number;
  zones: LeagueZonesDto | null;
  /** Ordenados por el puesto final esperado. */
  teams: TeamPredictionDto[];
  notice: string | null;
}

export interface TeamEvolutionDto {
  teamId: string;
  teamName: string;
  shortName: string;
  crestUrl: string | null;
  /** Una por jornada de matchdays. */
  champion: number[];
  promotion: number[];
  relegation: number[];
  position: number[];
}

export interface LeaguePredictionEvolutionDto {
  matchdays: number[];
  simulations: number;
  zones: LeagueZonesDto | null;
  teams: TeamEvolutionDto[];
}

/** Aciertos de la previa en unos partidos jugados. */
export interface PreviewTallyDto {
  matches: number;
  /** Acabó como la previa daba por más probable (victoria local, empate o victoria visitante). */
  hits: number;
  misses: number;
  /** Además, el resultado exacto más probable (se cuenta aparte: puede ser un empate aunque la previa diera ganador). */
  exactScores: number;
  /** Los que ganó el local: los que se acertarían dando siempre por ganador al local. */
  homeWins: number;
  draws: number;
}

export interface PreviewLeagueTallyDto {
  competitionId: string;
  name: string;
  territory: TerritoryDto;
  tally: PreviewTallyDto;
}

export interface PreviewMatchdayTallyDto {
  matchday: number;
  tally: PreviewTallyDto;
}

/** Partidos en los que la previa daba a su resultado una probabilidad del tramo [fromPercent, toPercent). */
export interface PreviewConfidenceDto {
  fromPercent: number;
  toPercent: number | null;
  /** Probabilidad media (0-1) que daba la previa en el tramo. */
  averageProbability: number;
  tally: PreviewTallyDto;
}

export interface PreviewCheckDto {
  matchId: string;
  matchday: number;
  kickoffAt: string;
  homeTeam: TeamRefDto;
  awayTeam: TeamRefDto;
  homeGoals: number;
  awayGoals: number;
  pick: PreviewPick;
  /** Probabilidad (0-1) que la previa daba a ese resultado. */
  pickProbability: number;
  mostLikelyScore: string;
  hit: boolean;
  exactScore: boolean;
}

export interface PreviewCompetitionAccuracyDto {
  competitionId: string;
  name: string;
  tally: PreviewTallyDto;
  matchdays: PreviewMatchdayTallyDto[];
  /** Jornadas con partidos jugados, de la última a la primera. */
  playedMatchdays: number[];
  /** Jornada de la lista de partidos: la pedida o la última jugada. */
  matchday: number | null;
  matches: PreviewCheckDto[];
}

/** Aciertos de la previa de los partidos jugados de la temporada elegida (público). */
/** Un equipo pedido (los tuyos) en una liga: su cuenta y sus partidos jugados con lo que daba la previa. */
export interface PreviewTeamAccuracyDto {
  team: TeamRefDto;
  competitionId: string;
  competitionName: string;
  tally: PreviewTallyDto;
  /** Jornada a jornada, de la primera a la última. */
  matches: PreviewCheckDto[];
}

export interface PreviewAccuracyDto {
  seasonLabel: string | null;
  total: PreviewTallyDto;
  leagues: PreviewLeagueTallyDto[];
  /** Todas las ligas juntas, por número de jornada. */
  matchdays: PreviewMatchdayTallyDto[];
  /** Todas las ligas juntas, según lo clara que veía la previa su resultado. */
  confidence: PreviewConfidenceDto[];
  /** La liga pedida; null sin ella o si no se jugó en la temporada elegida. */
  competition: PreviewCompetitionAccuracyDto | null;
  /** Los equipos pedidos con partidos jugados en la temporada elegida, en el orden pedido: uno por liga en la que jugaron. */
  teams: PreviewTeamAccuracyDto[];
}

/** Lo guardado de una jornada de una liga por el trabajo de los aciertos (administración). */
export interface PreviewAccuracyMatchdayStatusDto {
  matchday: number;
  tally: PreviewTallyDto;
  /** Cuándo cambió por última vez; null si aún no tiene nada contado. */
  updatedAt: string | null;
  /** Partidos jugados que faltan por contar o han cambiado desde que se contaron. */
  pending: number;
}

export interface PreviewAccuracyLeagueStatusDto {
  competitionId: string;
  name: string;
  territory: TerritoryDto;
  tally: PreviewTallyDto;
  /** Última jornada con partidos contados; null si ninguna. */
  lastMatchday: number | null;
  updatedAt: string | null;
  pending: number;
  /** Cada jornada con partidos jugados, de la última a la primera. */
  matchdays: PreviewAccuracyMatchdayStatusDto[];
}

/** Aciertos de la previa guardados, liga a liga y jornada a jornada, de la temporada elegida (administración). */
export interface PreviewAccuracyStatusDto {
  seasonLabel: string | null;
  total: PreviewTallyDto;
  updatedAt: string | null;
  /** Partidos jugados que faltan por contar o han cambiado: con 0, están al día. */
  pending: number;
  leagues: PreviewAccuracyLeagueStatusDto[];
  /** El trabajo que lo calcula (preview-accuracy). */
  job: JobDto | null;
}
