import { http } from './http';
import type { SeasonYearDto } from '@/types/api';

export const seasonsApi = {
  /** Temporadas de la app, de la más reciente a la más antigua (la actual marcada). */
  list: () => http<SeasonYearDto[]>('/api/seasons', { silent: true, cacheMs: 300_000, reference: true }),
};
