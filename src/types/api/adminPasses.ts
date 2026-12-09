import type { MatchDto } from './matches';
import type { MatchPassStatus } from './passes';
import type { ClubPayoutStatus, PassTransactionKind } from './payouts';

// --- Administración: histórico de pases y de transacciones ---

export interface HistoryClubDto {
  id: string;
  name: string;
}

/** Club y días (aaaa-mm-dd, hora de aquí; «hasta» incluye todo ese día). */
export interface PassHistoryFilters {
  clubId: string | null;
  from: string | null;
  to: string | null;
}

export interface PassHistoryRowDto {
  id: string;
  code: string;
  createdAt: string;
  clubId: string;
  clubName: string;
  teamName: string;
  match: MatchDto | null;
  /** Quién lo generó: «Nombre (técnico)» o «Club (club)». */
  createdBy: string;
  /** Salió de una solicitud de acceso aprobada. */
  fromRequest: boolean;
  recipient: string | null;
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number;
  currency: string;
  status: MatchPassStatus;
  expiresAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
  revokedAt: string | null;
  paidAt: string | null;
  paidCents: number | null;
  clubShareCents: number | null;
  platformShareCents: number | null;
  /** Pasarela que cobró la venta (fake = la simulada). */
  provider: string | null;
  paymentReference: string | null;
}

export interface PassHistoryDto {
  total: number;
  pending: number;
  redeemed: number;
  revoked: number;
  expired: number;
  sold: number;
  grossCents: number;
  clubShareCents: number;
  platformShareCents: number;
  currency: string;
  /** Los más recientes, hasta 1.000. */
  passes: PassHistoryRowDto[];
  clubs: HistoryClubDto[];
}

export interface PassTransactionRowDto {
  id: string;
  occurredAt: string;
  kind: PassTransactionKind;
  clubId: string;
  clubName: string;
  description: string;
  passCode: string | null;
  actor: string | null;
  grossCents: number;
  clubCents: number;
  platformCents: number;
  /** Saldo del club tras este movimiento. */
  clubBalanceAfterCents: number;
  currency: string;
  provider: string;
  reference: string | null;
  payoutStatus: ClubPayoutStatus | null;
  payoutReference: string | null;
  payoutPaidAt: string | null;
  payoutFailureReason: string | null;
}

export interface PassTransactionsDto {
  total: number;
  salesCount: number;
  grossCents: number;
  clubCreditCents: number;
  platformCents: number;
  /** Lo que han cobrado los clubes en el intervalo: sus cobros menos los devueltos. */
  paidOutCents: number;
  /** Saldo que los clubes tienen sin cobrar ahora mismo, sin mirar las fechas del filtro. */
  pendingBalanceCents: number;
  /** Cobros de camino al banco ahora mismo. */
  inTransitCents: number;
  currency: string;
  /** Los más recientes, hasta 1.000. */
  transactions: PassTransactionRowDto[];
  clubs: HistoryClubDto[];
}
