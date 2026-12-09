import { http, mediaBaseUrl } from './http';
import { REFERENCE_CACHE_MS, TAB_CACHE_MS } from './cacheTimes';
import type {
  CommentCheckDto,
  MatchOfficialsDto,
  OfficialDuty,
  PendingRefereeRatingDto,
  RefereeCategoryDto,
  RefereeCategoryListDto,
  RefereeClipRequest,
  RefereeDetailDto,
  RefereeSort,
  SortOrder,
} from '@/types/api';

/** Árbitros y notas de los equipos (solo clubes y cuerpos técnicos con licencia). */
export const refereesApi = {
  // Públicas: van sin token. Los árbitros se buscan siempre dentro de una categoría.
  categories: () => http<RefereeCategoryDto[]>('/api/referees/categories', { anonymous: true, cacheMs: REFERENCE_CACHE_MS, reference: true }),
  /** take: solo los primeros en ese orden (la portada enseña 5 de una categoría que puede tener 150). */
  category: (category: string, filter: { duty?: OfficialDuty; search?: string; sort?: RefereeSort; order?: SortOrder; take?: number } = {}) => {
    const query = new URLSearchParams(
      Object.entries(filter).filter((entry): entry is [string, string | number] => !!entry[1]).map(([key, value]) => [key, String(value)]),
    ).toString();
    return http<RefereeCategoryListDto>(`/api/referees/categories/${encodeURIComponent(category)}${query ? `?${query}` : ''}`, { anonymous: true });
  },
  get: (refereeId: string) => http<RefereeDetailDto>(`/api/referees/${refereeId}`, { anonymous: true }),
  pending: () => http<PendingRefereeRatingDto[]>('/api/referees/pending', { silent: true }),
  checkComment: (text: string) => http<CommentCheckDto>('/api/referees/comments/check', { method: 'POST', body: { text }, silent: true, keepCache: true }),
  /** poll: el sondeo mientras se preparan las jugadas adjuntas (sin caché ni barra de carga). */
  matchOfficials: (matchId: string, poll = false) =>
    http<MatchOfficialsDto>(`/api/matches/${matchId}/officials`, poll ? { silent: true } : { cacheMs: TAB_CACHE_MS }),
  /** clips: jugadas del vídeo del partido que subió el equipo, públicas con la nota (nunca con «No votado»). */
  rate: (
    matchId: string,
    refereeId: string,
    body: { score: number | null; comment: string | null; teamId?: string | null; confirmed: true; noVote?: boolean; clips?: RefereeClipRequest[] },
  ) => http<MatchOfficialsDto>(`/api/matches/${matchId}/officials/${refereeId}/rating`, { method: 'PUT', body }),
  /** Jugadas que quien puso la nota le añade después (el vídeo suele subirse días más tarde): definitivas como ella. */
  attachClips: (matchId: string, refereeId: string, body: { clips: RefereeClipRequest[]; teamId?: string | null; confirmed: true }) =>
    http<MatchOfficialsDto>(`/api/matches/${matchId}/officials/${refereeId}/rating/clips`, { method: 'POST', body }),
  /** «No votado» para todo el equipo arbitral del partido al que el equipo aún no ha contestado. */
  noVote: (matchId: string, teamId: string | null) =>
    http<MatchOfficialsDto>(`/api/matches/${matchId}/officials/no-vote`, { method: 'POST', body: { teamId, confirmed: true } }),
  /** Las jugadas adjuntas son públicas: el reproductor y la portada van sin ticket al servicio de vídeo. */
  clipStreamUrl: (clipId: string) => `${mediaBaseUrl}/media/referee-clips/${clipId}/stream`,
  clipPosterUrl: (clipId: string) => `${mediaBaseUrl}/media/referee-clips/${clipId}/poster`,
};
