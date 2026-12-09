import { http } from './http';
import { qs } from './queryString';
import type { ClubAgendaDto } from '@/types/clubAgenda';

/** Agenda de todos los equipos del club (entrenamientos y partidos de cada plantilla). Solo la cuenta de club. */
export const clubAgendaApi = {
  get: (from: string, to: string, teamId?: string | null) => http<ClubAgendaDto>(`/api/clubs/me/agenda${qs({ from, to, teamId })}`),
};
