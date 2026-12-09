import { http } from './http';
import { qs } from './queryString';
import type {
  BoxOfficeDto,
  BoxOfficeEntriesResultDto,
  BoxOfficeOperationInput,
  BoxOfficeStampDto,
  BoxOfficeTarget,
  TicketTypeInput,
} from '@/types/attendance';

const boxOfficePath = (target: BoxOfficeTarget) =>
  target.kind === 'club'
    ? `/api/clubs/me/attendance/matches/${target.matchId}/box-office`
    : `/api/box-office/${encodeURIComponent(target.token)}`;

/**
 * Taquilla en directo de un partido: la de la cuenta del club (por el partido) o la del enlace de la puerta (sin cuenta,
 * por su código). Los toques y la huella van sin barra de carga: se mandan y se preguntan sin parar mientras se cobra.
 */
export const boxOfficeApi = {
  get: (target: BoxOfficeTarget, deviceId: string, silent = false) =>
    http<BoxOfficeDto>(`${boxOfficePath(target)}${qs({ deviceId })}`, { anonymous: target.kind === 'door', silent }),
  stamp: (target: BoxOfficeTarget) =>
    http<BoxOfficeStampDto>(`${boxOfficePath(target)}/stamp`, { anonymous: target.kind === 'door', silent: true }),
  /** Iniciar la recaudación; la cuenta del club puede traer los tipos y precios con los que se abre. */
  open: (target: BoxOfficeTarget, deviceId: string, tickets: TicketTypeInput[] | null = null) =>
    target.kind === 'club'
      ? http<BoxOfficeDto>(`${boxOfficePath(target)}/open`, { method: 'POST', body: { tickets, deviceId } })
      : http<BoxOfficeDto>(`${boxOfficePath(target)}/open${qs({ deviceId })}`, { method: 'POST', anonymous: true }),
  entries: (target: BoxOfficeTarget, deviceId: string, operations: BoxOfficeOperationInput[]) =>
    http<BoxOfficeEntriesResultDto>(`${boxOfficePath(target)}/entries`, {
      method: 'POST',
      body: { deviceId, operations },
      anonymous: target.kind === 'door',
      silent: true,
      keepCache: true,
    }),
  close: (target: BoxOfficeTarget, deviceId: string) =>
    http<BoxOfficeDto>(`${boxOfficePath(target)}/close${qs({ deviceId })}`, { method: 'POST', anonymous: target.kind === 'door' }),
  /** Solo la cuenta del club: tipos de entrada y precios antes de abrirla o con ella abierta. */
  setTickets: (matchId: string, tickets: TicketTypeInput[]) =>
    http<BoxOfficeDto>(`${boxOfficePath({ kind: 'club', matchId })}/tickets`, { method: 'PUT', body: { tickets } }),
  createDoorLink: (matchId: string) => http<BoxOfficeDto>(`${boxOfficePath({ kind: 'club', matchId })}/door-link`, { method: 'POST' }),
  removeDoorLink: (matchId: string) => http<BoxOfficeDto>(`${boxOfficePath({ kind: 'club', matchId })}/door-link`, { method: 'DELETE' }),
};
