import type { HighlightClipStatus } from '../highlights';
import type { OfficialRole, RefereeCallKind, RefereeCallVerdict, RefereeRaterDto } from './referees';

// --- Moderación (administración) ---

export type CommentFilter = 'All' | 'Flagged' | 'Hidden' | 'Visible';
export type ForbiddenWordKind = 'Profanity' | 'Insult' | 'Slur' | 'Threat';

export interface RefereeCommentAdminDto {
  ratingId: string;
  refereeId: string;
  refereeName: string;
  matchId: string;
  kickoffAt: string;
  homeTeamName: string;
  awayTeamName: string;
  teamName: string;
  ratedBy: RefereeRaterDto;
  role: OfficialRole;
  score: number | null;
  /** El comentario completo, también si está retirado. */
  comment: string;
  hidden: boolean;
  hiddenAt: string | null;
  /** Palabras de la lista actual que contiene. */
  flaggedTerms: string[];
  ratedAt: string;
}

export interface RefereeCommentsDto {
  total: number;
  flagged: number;
  hidden: number;
  comments: RefereeCommentAdminDto[];
}

/** Una jugada adjunta a una nota, para la administración: con la explicación completa también si está retirada. */
export interface RefereeClipAdminDto {
  clipId: string;
  ratingId: string;
  refereeId: string;
  refereeName: string;
  matchId: string;
  kickoffAt: string;
  homeTeamName: string;
  awayTeamName: string;
  teamName: string;
  ratedBy: RefereeRaterDto;
  role: OfficialRole;
  score: number | null;
  verdict: RefereeCallVerdict;
  call: RefereeCallKind;
  minute: number | null;
  note: string | null;
  durationSeconds: number;
  status: HighlightClipStatus;
  /** Retirada: la nota sigue, la jugada no se enseña (ni aquí se puede ver). */
  hidden: boolean;
  hiddenAt: string | null;
  /** Palabras de la lista actual que contiene la explicación. */
  flaggedTerms: string[];
  ratedAt: string;
}

export interface RefereeClipsAdminDto {
  total: number;
  flagged: number;
  hidden: number;
  clips: RefereeClipAdminDto[];
}

export interface ForbiddenWordDto {
  term: string;
  kind: ForbiddenWordKind;
  createdAt: string;
}

export interface ForbiddenWordsDto {
  total: number;
  words: ForbiddenWordDto[];
}
