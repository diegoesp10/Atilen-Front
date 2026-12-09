import { http } from './http';
import { REFERENCE_CACHE_MS } from './cacheTimes';
import type { CompetitionDto, CompetitionMatchdayDto } from '@/types/api';

export const competitionsApi = {
  list: () => http<CompetitionDto[]>('/api/competitions', { cacheMs: REFERENCE_CACHE_MS, reference: true }),
  /** Partidos de una jornada; sin número, la jornada en curso o la próxima. */
  matchday: (competitionId: string, matchday?: number | null) =>
    http<CompetitionMatchdayDto>(`/api/competitions/${competitionId}/matchdays/${matchday ?? 'current'}`),
};
