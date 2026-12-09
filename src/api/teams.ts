import { http } from './http';
import { PAGE_STALE_MS } from './cacheTimes';
import type { MatchDto, PlayerCardDto, TeamDetailDto, TeamSummaryDto } from '@/types/api';
import type { TeamFederationsDto } from '@/types/federations';

export const teamsApi = {
  list: (competitionId: string) => http<TeamSummaryDto[]>(`/api/teams?competitionId=${encodeURIComponent(competitionId)}`),
  /** Ficha de un jugador (con sesión): la básica siempre; la completa si es de tu club o la ha hecho pública. */
  playerCard: (teamId: string, entryId: string) => http<PlayerCardDto>(`/api/teams/${teamId}/roster/${entryId}`),
  get: (teamId: string) => http<TeamDetailDto>(`/api/teams/${teamId}`, { staleMs: PAGE_STALE_MS }),
  matches: (teamId: string) => http<MatchDto[]>(`/api/teams/${teamId}/matches`, { staleMs: PAGE_STALE_MS }),
  /** Con sesión: la Federación Nacional y la de la comunidad del equipo, con sus correos. */
  federations: (teamId: string) => http<TeamFederationsDto>(`/api/teams/${teamId}/federations`),
};
