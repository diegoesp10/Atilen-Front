import type { HighlightClipStatus } from '../highlights';
import type { CompetitionLevel, StaffRole } from './common';
import type { TerritoryDto } from './competitions';
import type { MatchDto, TeamRefDto } from './matches';

// --- Árbitros (solo clubes y cuerpos técnicos con licencia) ---

export type OfficialRole = 'Referee' | 'AssistantReferee1' | 'AssistantReferee2' | 'FourthOfficial';

export interface RefereeStatsDto {
  matches: number;
  /** Notas puestas (sin contar los «No votado»). */
  ratings: number;
  /** Nota media 0-10; null sin notas. */
  average: number | null;
  /** Veces que un equipo decidió no votarle. */
  noVotes: number;
  /** Cuántas notas de cada valor, de 0 a 10. */
  distribution: number[];
}

/** Main: árbitro principal; Assistant: asistente o cuarto árbitro. */
export type OfficialDuty = 'Main' | 'Assistant';

export interface RefereeCategoryDto {
  /** Clave para filtrar («3a-asturfutbol»). */
  key: string;
  name: string;
  level: CompetitionLevel;
  tier: number;
  territory: TerritoryDto;
  /** Árbitros principales con algún partido en la categoría. */
  referees: number;
  /** Asistentes y cuartos árbitros. */
  assistants: number;
  matches: number;
  ratings: number;
  /** Ligas (cada grupo) de la categoría: con ellas se reconoce la de los equipos de la cuenta. */
  competitionIds: string[];
}

export type RefereeSort = 'Average' | 'Ratings' | 'Matches' | 'Name' | 'LastMatch';
export type SortOrder = 'Desc' | 'Asc';

/** Los árbitros de una categoría, en el orden pedido. */
export interface RefereeCategoryListDto {
  category: RefereeCategoryDto;
  duty: OfficialDuty | null;
  sort: RefereeSort;
  order: SortOrder;
  referees: RefereeSummaryDto[];
}

/** Un árbitro en una categoría y función: sale una vez por cada combinación en que ha estado. */
export interface RefereeSummaryDto {
  id: string;
  name: string;
  categoryKey: string;
  category: string;
  duty: OfficialDuty;
  matches: number;
  ratings: number;
  average: number | null;
  lastMatchAt: string | null;
}

/** Quién puso una nota, tal como era al votar: el club o un técnico de su cuerpo técnico. */
export interface RefereeRaterDto {
  name: string;
  club: boolean;
  /** Función del técnico en la plantilla; null si la puso el club. */
  staffRole: StaffRole | null;
}

/** La nota (definitiva) de un equipo a un árbitro en un partido, con quién la puso y por qué. */
export interface TeamRatingDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  /** De 0 a 10; null si el equipo decidió no votar. */
  score: number | null;
  /** «No votado»: el equipo decidió no puntuarle; queda quién lo decidió, sin nota ni comentario. */
  noVote: boolean;
  /** Null si no lo hay o si la administración lo retiró. */
  comment: string | null;
  /** Comentario retirado por la administración por no respetar las normas (la nota sigue). */
  commentHidden: boolean;
  /** Jugadas del vídeo del partido que el equipo adjuntó a su nota (públicas, como ella). */
  clips: RefereeClipDto[];
  ratedBy: RefereeRaterDto;
  ratedAt: string;
}

/** Lo que enseña una jugada adjunta: que el árbitro acertó o que se equivocó. */
export type RefereeCallVerdict = 'Right' | 'Wrong';
/** La decisión arbitral de la jugada. */
export type RefereeCallKind = 'Foul' | 'Penalty' | 'Offside' | 'Card' | 'Goal' | 'Handball' | 'Other';

/** Una jugada adjunta a la nota de un equipo: se ve sin cuenta en /media/referee-clips/{id}/stream (y su portada en …/poster). */
export interface RefereeClipDto {
  id: string;
  verdict: RefereeCallVerdict;
  call: RefereeCallKind;
  /** Minuto del partido, si el equipo lo dijo. */
  minute: number | null;
  /** Null si no la explicó o si la administración la retiró. */
  note: string | null;
  durationSeconds: number;
  /** Pending o Rendering mientras se recorta; Ready para verla; Failed si no se pudo preparar. */
  status: HighlightClipStatus;
  /** Lista y sin retirar: tiene portada. */
  hasPoster: boolean;
  /** Retirada por la administración por no respetar las normas: ni se ve ni se explica. */
  hidden: boolean;
}

/** Una jugada que se adjunta al guardar la nota: el tramo del vídeo de este partido que subió el equipo y lo que enseña. */
export interface RefereeClipRequest {
  videoId: string;
  startSeconds: number;
  endSeconds: number;
  verdict: RefereeCallVerdict;
  call: RefereeCallKind;
  minute: number | null;
  note: string | null;
}

export interface RefereeRatingDto {
  matchId: string;
  kickoffAt: string;
  homeTeamName: string;
  awayTeamName: string;
  categoryKey: string | null;
  category: string | null;
  /** Equipo que puso la nota. */
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  role: OfficialRole;
  /** De 0 a 10; null si el equipo decidió no votar. */
  score: number | null;
  noVote: boolean;
  comment: string | null;
  commentHidden: boolean;
  clips: RefereeClipDto[];
  ratedBy: RefereeRaterDto;
  ratedAt: string;
}

/** Si un comentario se puede publicar o qué palabras prohibidas lleva. */
export interface CommentCheckDto {
  allowed: boolean;
  terms: string[];
  message: string | null;
}

export interface RefereeMatchDto {
  match: MatchDto;
  categoryKey: string | null;
  category: string | null;
  role: OfficialRole;
  ratings: number;
  average: number | null;
  /** Las notas de los dos equipos en ese partido, primero la del local. */
  teamRatings: TeamRatingDto[];
}

export interface RefereeDetailDto {
  id: string;
  name: string;
  /** Su ficha en futbolasturiano.es, si la publica. */
  profileUrl: string | null;
  stats: RefereeStatsDto;
  /** Sus cifras en cada categoría como principal y como asistente, de la categoría más alta a la más baja. */
  byCategory: RefereeCategoryStatsDto[];
  /** Las mejores notas con comentario. */
  best: RefereeRatingDto[];
  ratings: RefereeRatingDto[];
  matches: RefereeMatchDto[];
}

export interface RefereeCategoryStatsDto {
  categoryKey: string;
  category: string;
  duty: OfficialDuty;
  matches: number;
  ratings: number;
  average: number | null;
}

export interface MatchOfficialDto {
  refereeId: string;
  name: string;
  role: OfficialRole;
  /** Media que le ponen en esa función (principal o asistente), en todos sus partidos. */
  average: number | null;
  ratings: number;
  /** Las notas de los dos equipos en este partido, primero la del local. */
  teamRatings: TeamRatingDto[];
  /** La nota de tu equipo en este partido, si ya la ha puesto: es definitiva. */
  myScore: number | null;
  /** Tu equipo decidió no votarle en este partido (también definitivo). */
  myNoVote: boolean;
  /** Jugadas que aún puedes añadir a la nota de tu equipo: solo quien la puso, hasta 5 entre todas; 0 si no se puede. */
  myClipsLeft: number;
}

export interface MatchOfficialsDto {
  matchId: string;
  homeTeam: TeamRefDto;
  awayTeam: TeamRefDto;
  categoryKey: string | null;
  category: string | null;
  played: boolean;
  /** La cuenta puede puntuar ahora en nombre de uno de los dos equipos (club o cuerpo técnico, con licencia). */
  canRate: boolean;
  /** La cuenta es de uno de los dos equipos pero no tiene licencia vigente para puntuar. */
  needsLicense: boolean;
  raterTeamId: string | null;
  raterTeamName: string | null;
  officials: MatchOfficialDto[];
}

export interface PendingRefereeRatingDto {
  match: MatchDto;
  teamId: string;
  teamName: string;
  officials: number;
  /** Cuántos ha contestado ya el equipo (con nota o «No votado»). */
  rated: number;
  /** De esos, cuántos quedaron como «No votado». */
  noVotes: number;
}
