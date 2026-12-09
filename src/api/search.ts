import { http } from './http';
import type { SearchResultsDto, SearchType } from '@/types/api';

/** Buscador de toda la app (ligas, equipos, clubes, jugadores, partidos y tus plantillas); solo con sesión. */
export const searchApi = {
  query: (q: string, type: SearchType | null = null, limit = 6) =>
    http<SearchResultsDto>(`/api/search?q=${encodeURIComponent(q)}&limit=${limit}${type ? `&type=${type}` : ''}`, { silent: true, cacheMs: 30_000 }),
};
