import { http } from './http';
import { REFERENCE_CACHE_MS } from './cacheTimes';
import type {
  AppointmentDto,
  ClubCatalogDto,
  ClubDto,
  ClubSocialLinksDto,
  ClubSquadDto,
  ClubTeamsChangeDto,
  CreateAppointmentRequest,
  RosterEntryDetailDto,
  RosterEntryDto,
  RosterEntryRequest,
  TeamCrestImportDto,
  TeamProfileDto,
} from '@/types/api';
import type { ClubFederationsDto, Community } from '@/types/federations';

/** Clubes: sus equipos y los nombramientos de sus técnicos. */
export const clubsApi = {
  catalog: (search?: string) => http<ClubCatalogDto[]>(`/api/clubs/catalog${search ? `?search=${encodeURIComponent(search)}` : ''}`, { cacheMs: REFERENCE_CACHE_MS }),
  me: () => http<ClubDto>('/api/clubs/me'),
  /** Web y redes sociales del club (vale el enlace del perfil o solo el usuario; vacío la quita): salen en la ficha pública de sus equipos. */
  setSocialLinks: (links: ClubSocialLinksDto) => http<ClubSocialLinksDto>('/api/clubs/me/social-links', { method: 'PUT', body: links }),
  /** Vincular un filial: cada equipo más del que lleva la licencia se paga aparte; con un periodo pagado se cobra al momento la parte que queda. */
  addTeam: (teamId: string) => http<ClubTeamsChangeDto>('/api/clubs/me/teams', { method: 'POST', body: { teamId } }),
  /** La comunidad de su federación (elegida o sacada de sus equipos) y sus dos federaciones, la nacional y la de la comunidad. */
  federations: () => http<ClubFederationsDto>('/api/clubs/me/federations'),
  /** null: que la comunidad vuelva a salir sola por la provincia o la liga de sus equipos. */
  setCommunity: (community: Community | null) => http<ClubFederationsDto>('/api/clubs/me/federations', { method: 'PUT', body: { community } }),
  /** Quitar un filial: deja de pagarse, con sus ampliaciones de espacio, en la renovación. */
  removeTeam: (teamId: string) => http<ClubTeamsChangeDto>(`/api/clubs/me/teams/${teamId}`, { method: 'DELETE' }),
  /** Plantilla del equipo en la temporada del partido (o en la que se está viendo); la crea si no existe. */
  openSquad: (teamId: string, matchId?: string) =>
    http<ClubSquadDto>(`/api/clubs/me/teams/${teamId}/squad`, { method: 'POST', body: { matchId: matchId ?? null } }),
  /** Medidas del terreno de juego (metros); los dos a null para quitarlas. Las usa el analizador de vídeo. */
  setTeamPitch: (teamId: string, lengthM: number | null, widthM: number | null) =>
    http<TeamProfileDto>(`/api/clubs/me/teams/${teamId}/pitch`, { method: 'PUT', body: { lengthM, widthM } }),
  addRosterEntry: (teamId: string, body: RosterEntryRequest) => http<RosterEntryDto[]>(`/api/clubs/me/teams/${teamId}/roster`, { method: 'POST', body }),
  updateRosterEntry: (teamId: string, entryId: string, body: RosterEntryRequest) =>
    http<RosterEntryDto[]>(`/api/clubs/me/teams/${teamId}/roster/${entryId}`, { method: 'PUT', body }),
  removeRosterEntry: (teamId: string, entryId: string) => http<RosterEntryDto[]>(`/api/clubs/me/teams/${teamId}/roster/${entryId}`, { method: 'DELETE' }),
  rosterEntry: (teamId: string, entryId: string) => http<RosterEntryDetailDto>(`/api/clubs/me/teams/${teamId}/roster/${entryId}`),
  uploadRosterPhoto: (teamId: string, entryId: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return http<RosterEntryDto[]>(`/api/clubs/me/teams/${teamId}/roster/${entryId}/photo`, { method: 'PUT', body });
  },
  uploadTeamCrest: (teamId: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return http<TeamCrestImportDto>(`/api/clubs/me/teams/${teamId}/crest`, { method: 'PUT', body });
  },
  createAppointment: (body: CreateAppointmentRequest) => http<AppointmentDto>('/api/clubs/me/appointments', { method: 'POST', body }),
  updateAppointment: (appointmentId: string, validUntil: string) =>
    http<AppointmentDto>(`/api/clubs/me/appointments/${appointmentId}`, { method: 'PUT', body: { validUntil } }),
  revokeAppointment: (appointmentId: string) => http<AppointmentDto>(`/api/clubs/me/appointments/${appointmentId}`, { method: 'DELETE' }),
};
