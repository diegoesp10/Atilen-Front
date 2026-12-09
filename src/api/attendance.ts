import { http, httpBlob } from './http';
import { qs } from './queryString';
import type {
  AttendanceExportFormat,
  ClubAttendanceDto,
  MatchAttendanceDto,
  MatchAttendanceRequest,
  OwnMatchRequest,
} from '@/types/attendance';

/** Taquilla del club: personas y entradas de los partidos en casa de sus equipos. Solo la cuenta de club. */
export const attendanceApi = {
  get: (teamId?: string | null, silent = false) => http<ClubAttendanceDto>(`/api/clubs/me/attendance${qs({ teamId })}`, { silent }),
  /** Apuntar o corregir a mano (con la taquilla cerrada): las cifras quedan como vienen, con lo contado en la puerta dentro. */
  record: (matchId: string, body: MatchAttendanceRequest) =>
    http<MatchAttendanceDto>(`/api/clubs/me/attendance/matches/${matchId}`, { method: 'PUT', body }),
  remove: (matchId: string) => http<MatchAttendanceDto>(`/api/clubs/me/attendance/matches/${matchId}`, { method: 'DELETE' }),
  /**
   * Libro de Excel (Resumen, Partidos y Entradas) o CSV para Excel en español (un renglón por tipo de entrada y el total
   * al final). Sin partidos, toda la temporada (o la del equipo); con ellos, solo esos (matchId repetido).
   */
  export: (format: AttendanceExportFormat, teamId?: string | null, matchIds?: readonly string[] | null) => {
    const query = new URLSearchParams({ format });
    if (teamId) query.set('teamId', teamId);
    for (const id of matchIds ?? []) query.append('matchId', id);
    return httpBlob(`/api/clubs/me/attendance/export?${query.toString()}`);
  },
  /** Partidos propios (amistosos, copa, torneos...): los que no trae la liga, para llevar su taquilla. Devuelven su fila. */
  createOwn: (body: OwnMatchRequest) => http<MatchAttendanceDto>('/api/clubs/me/attendance/own-matches', { method: 'POST', body }),
  updateOwn: (id: string, body: OwnMatchRequest) =>
    http<MatchAttendanceDto>(`/api/clubs/me/attendance/own-matches/${id}`, { method: 'PUT', body }),
  removeOwn: (id: string) => http<void>(`/api/clubs/me/attendance/own-matches/${id}`, { method: 'DELETE' }),
};
