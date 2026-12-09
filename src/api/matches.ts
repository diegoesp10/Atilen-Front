import { http } from './http';
import { PAGE_STALE_MS, TAB_CACHE_MS } from './cacheTimes';
import type {
  MatchDetailDto,
  MatchPreviewDto,
  MatchVideoDto,
  MatchVideoProgressDto,
  OfficialSheetDto,
} from '@/types/api';

export const matchesApi = {
  get: (matchId: string) => http<MatchDetailDto>(`/api/matches/${matchId}`, { staleMs: PAGE_STALE_MS }),
  /** Acta pública del partido, de la federación (o por qué aún no está). */
  officialSheet: (matchId: string) =>
    http<OfficialSheetDto>(`/api/matches/${matchId}/official-sheet`),
  /** silent: sondeo mientras un vídeo se comprime, sin encender la barra de carga. */
  videos: (matchId: string, silent = false) => http<MatchVideoDto[]>(`/api/matches/${matchId}/videos`, { silent }),
  /** Solo el estado y el avance de los vídeos que se están comprimiendo (una consulta), para seguirlos sin pedir la lista. */
  videosProgress: (matchId: string, ids: string[]) =>
    http<MatchVideoProgressDto[]>(`/api/matches/${matchId}/videos/progress?${ids.map((id) => `id=${encodeURIComponent(id)}`).join('&')}`, { silent: true }),
  /** Previa con probabilidades y análisis del rival (solo cuerpo técnico). */
  preview: (matchId: string) => http<MatchPreviewDto>(`/api/matches/${matchId}/preview`, { cacheMs: TAB_CACHE_MS }),
};
