import { http } from './http';
import type {
  JoinSquadAsPlayerRequest,
  PerformanceWithMatchDto,
  PlayerDashboardDto,
  PlayerDto,
  SquadInviteDto,
  SuggestionDto,
  SuggestPerformanceRequest,
} from '@/types/api';

/** Lo que puede hacer un jugador: vincularse a su ficha y consultar sus números. */
export const playersApi = {
  invite: (inviteCode: string) => http<SquadInviteDto>(`/api/players/me/invite/${encodeURIComponent(inviteCode.trim())}`),
  joinSquad: (body: JoinSquadAsPlayerRequest) => http<PlayerDto>('/api/players/me/squad', { method: 'POST', body }),
  leaveSquad: () => http<PlayerDto>('/api/players/me/squad', { method: 'DELETE' }),
  uploadPhoto: (file: File) => {
    const body = new FormData();
    body.append('file', file, file.name);
    return http<PlayerDto>('/api/players/me/photo', { method: 'PUT', body });
  },
  deletePhoto: () => http<PlayerDto>('/api/players/me/photo', { method: 'DELETE' }),
  /** Perfil completo visible para cualquier cuenta con sesión (true) o solo para tu club y tu plantilla (false). */
  setPublicProfile: (isPublic: boolean) => http<PlayerDto>('/api/players/me/public-profile', { method: 'PUT', body: { public: isPublic } }),
  dashboard: () => http<PlayerDashboardDto>('/api/players/me/dashboard'),
  performances: () => http<PerformanceWithMatchDto[]>('/api/players/me/performances'),
  /** Propone corregir o crear su línea del acta de un partido; la decide su club o su cuerpo técnico. */
  suggest: (body: SuggestPerformanceRequest) => http<SuggestionDto>('/api/players/me/suggestions', { method: 'POST', body }),
  suggestions: () => http<SuggestionDto[]>('/api/players/me/suggestions'),
};
