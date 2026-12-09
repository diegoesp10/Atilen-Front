import { http } from './http';
import type {
  ApprovePassRequest,
  ClubPassPricesDto,
  ClubPassRequestDto,
  ClubPayoutsDto,
  CreateMatchPassRequest,
  GiveableSquadDto,
  GivenPassesDto,
  MatchPassDto,
  MatchPassesDto,
  MatchPassPriceDto,
  MyPassDto,
  MyPassesDto,
  MyPassRequestDto,
  PassAccessRequest,
  PassEarningsDto,
  PassPreviewDto,
  PassRecipientDto,
  PayoutOnboardingDto,
} from '@/types/api';

/** Pases por partido: lo único que abre el acta interna y el vídeo a quien no es de la plantilla. */
export const passesApi = {
  forMatch: (squadId: string, matchId: string) => http<MatchPassesDto>(`/api/squads/${squadId}/matches/${matchId}/passes`),
  create: (squadId: string, matchId: string, body: CreateMatchPassRequest) =>
    http<MatchPassDto>(`/api/squads/${squadId}/matches/${matchId}/passes`, { method: 'POST', body }),
  /** A qué cuenta se puede mandar un pase de esa plantilla (desde 2 letras; hasta 20). Lo usa el buscador mientras se escribe. */
  recipients: (squadId: string, q: string) =>
    http<PassRecipientDto[]>(`/api/squads/${squadId}/pass-recipients?q=${encodeURIComponent(q)}`, { silent: true }),
  revoke: (squadId: string, matchId: string, passId: string) =>
    http<MatchPassesDto>(`/api/squads/${squadId}/matches/${matchId}/passes/${passId}`, { method: 'DELETE' }),
  mine: () => http<MyPassesDto>('/api/passes/mine'),
  /** Los que ha dado la cuenta: el técnico, los suyos; el club, todos los de sus equipos, con quién los dio. */
  given: () => http<GivenPassesDto>('/api/passes/given'),
  /** Plantillas y partidos jugados de los que puede dar pases (se generan con `create`, con las mismas comprobaciones). */
  giveable: () => http<GiveableSquadDto[]>('/api/passes/giveable'),
  preview: (code: string) => http<PassPreviewDto>(`/api/passes/${encodeURIComponent(code)}`),
  redeem: (code: string) => http<MyPassDto>(`/api/passes/${encodeURIComponent(code)}/redeem`, { method: 'POST' }),
  request: (body: PassAccessRequest) => http<MyPassRequestDto>('/api/passes/requests', { method: 'POST', body }),
  cancelRequest: (requestId: string) => http<boolean>(`/api/passes/requests/${requestId}`, { method: 'DELETE' }),
  clubRequests: () => http<ClubPassRequestDto[]>('/api/clubs/me/passes/requests'),
  approve: (requestId: string, body: ApprovePassRequest) =>
    http<ClubPassRequestDto>(`/api/clubs/me/passes/requests/${requestId}/approve`, { method: 'POST', body }),
  reject: (requestId: string) => http<ClubPassRequestDto>(`/api/clubs/me/passes/requests/${requestId}/reject`, { method: 'POST' }),
  prices: () => http<ClubPassPricesDto>('/api/clubs/me/passes/prices'),
  setPrices: (sheetPriceCents: number, videoPriceCents: number) =>
    http<ClubPassPricesDto>('/api/clubs/me/passes/prices', { method: 'PUT', body: { sheetPriceCents, videoPriceCents } }),
  setMatchPrice: (squadId: string, matchId: string, sheetPriceCents: number | null, videoPriceCents: number | null) =>
    http<MatchPassPriceDto>(`/api/clubs/me/passes/prices/squads/${squadId}/matches/${matchId}`, { method: 'PUT', body: { sheetPriceCents, videoPriceCents } }),
  earnings: () => http<PassEarningsDto>('/api/clubs/me/passes/earnings'),
  /** Saldo del club con los pases: lo acumulado, sus cobros y los movimientos. */
  payouts: () => http<ClubPayoutsDto>('/api/clubs/me/payouts'),
  startPayoutAccount: () => http<PayoutOnboardingDto>('/api/clubs/me/payouts/account', { method: 'POST' }),
  /** «Cobrar»: todo el saldo a la cuenta de cobro del club. */
  requestPayout: () => http<ClubPayoutsDto>('/api/clubs/me/payouts', { method: 'POST' }),
};
