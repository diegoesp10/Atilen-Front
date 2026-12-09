import type { MatchDto, TeamRefDto } from './matches';

// --- Previa del partido (cuerpo técnico) ---

export interface MatchPreviewDto {
  match: MatchDto;
  competitionName: string;
  home: TeamPreviewDto;
  away: TeamPreviewDto;
  prediction: PredictionDto;
  dataNotes: string[];
  /** Hasta cuándo cuentan los datos: el inicio del partido (la previa de la jornada 1 no sabe nada de la 10). */
  asOf?: string | null;
  /** Partidos de la liga jugados antes de este. */
  leagueMatchesBefore?: number;
  /** true: clasificación calculada con los resultados de antes del partido; false: la oficial de hoy. */
  tableFromResults?: boolean;
  /** Enfrentamientos anteriores entre los dos equipos, de esta temporada y de las pasadas guardadas. */
  headToHead?: HeadToHeadDto | null;
}

export interface HeadToHeadDto {
  played: number;
  /** Victorias del local de este partido, jugara donde jugara aquellos. */
  homeWins: number;
  draws: number;
  awayWins: number;
  homeGoals: number;
  awayGoals: number;
  /** Temporadas distintas con algún enfrentamiento. */
  seasons: number;
  /** Del más reciente al más antiguo. */
  matches: HeadToHeadMatchDto[];
}

export interface HeadToHeadMatchDto {
  matchId: string;
  seasonLabel: string;
  competitionName: string;
  matchday: number;
  kickoffAt: string;
  homeTeam: TeamRefDto;
  awayTeam: TeamRefDto;
  homeGoals: number;
  awayGoals: number;
  /** Para el local de este partido. */
  outcome: 'W' | 'D' | 'L';
  /** De la misma temporada y liga. */
  sameSeason: boolean;
}

export interface TeamPreviewDto {
  team: TeamRefDto;
  position: number | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  pointsPerMatch: number;
  goalsForPerMatch: number;
  goalsAgainstPerMatch: number;
  atVenue: VenueRecordDto;
  form: FormResultDto[];
  officialSheets: number;
  inFormPlayers: PreviewPlayerDto[];
  setPieces: SetPiecesDto;
}

export interface VenueRecordDto {
  label: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
}

export interface FormResultDto {
  matchId: string;
  matchday: number;
  opponentName: string;
  home: boolean;
  goalsFor: number;
  goalsAgainst: number;
  outcome: 'W' | 'D' | 'L';
  opponentId: string;
  opponentCrestUrl: string | null;
}

export interface PreviewPlayerDto {
  name: string;
  /** El dorsal que más ha llevado según las actas oficiales. */
  shirtNumber: number | null;
  matches: number;
  started: number;
  minutes: number;
  goals: number;
  penaltyGoals: number;
  yellowCards: number;
  redCards: number;
  goalsLastThree: number;
  formScore: number;
  photoUrl: string | null;
}

export interface SetPiecesDto {
  penaltyGoalsFor: number;
  penaltyGoalsAgainst: number;
  ownGoalsFor: number;
  ownGoalsAgainst: number;
  yellowCards: number;
  redCards: number;
}

export interface PredictionDto {
  homeWin: number;
  draw: number;
  awayWin: number;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  mostLikelyScore: string;
  reasons: string[];
  /** El resultado que da la previa: el más probable. Con él se cuentan sus aciertos. */
  pick: PreviewPick;
}

/** Lo que da la previa: victoria local, empate o victoria visitante. */
export type PreviewPick = 'Home' | 'Draw' | 'Away';
