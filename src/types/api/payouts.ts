// --- Saldo del club con los pases y sus cobros ---

export type PayoutAccountStatus = 'Pending' | 'Active' | 'Restricted';
export type ClubPayoutStatus = 'Requested' | 'InTransit' | 'Paid' | 'Failed';
export type PassTransactionKind = 'Sale' | 'Payout' | 'PayoutReturned';

export interface PayoutAccountDto {
  status: PayoutAccountStatus;
  /** Últimos cuatro dígitos de la cuenta bancaria, para reconocerla; el número entero solo lo tiene la pasarela. */
  bankLast4: string | null;
  activatedAt: string | null;
}

export interface ClubPayoutDto {
  id: string;
  amountCents: number;
  currency: string;
  status: ClubPayoutStatus;
  /** Lo mandó la app sola porque el saldo llevaba demasiado tiempo sin cobrarse. */
  automatic: boolean;
  bankLast4: string | null;
  requestedBy: string;
  requestedAt: string;
  expectedArrivalAt: string | null;
  paidAt: string | null;
  failedAt: string | null;
  failureReason: string | null;
}

export interface PassMovementDto {
  id: string;
  occurredAt: string;
  kind: PassTransactionKind;
  description: string;
  /** El comprador en una venta; quien pidió el cobro (null si lo mandó la app sola). */
  actor: string | null;
  grossCents: number;
  /** Lo que suma o resta al saldo del club. */
  clubCents: number;
  platformCents: number;
  /** Saldo del club tras este movimiento. */
  balanceAfterCents: number;
  currency: string;
  payoutStatus: ClubPayoutStatus | null;
}

export interface ClubPayoutsDto {
  /** Lo acumulado que el club puede cobrar ya. */
  balanceCents: number;
  /** Cobros pedidos que van de camino al banco. */
  inTransitCents: number;
  /** Lo que ya ha llegado al banco del club. */
  paidOutCents: number;
  /** Lo ganado con pases desde el principio. */
  earnedCents: number;
  minPayoutCents: number;
  /** Días que puede pasar el saldo sin cobrarse antes de que la app lo mande sola. */
  autoPayoutDays: number;
  currency: string;
  clubSharePercent: number;
  /** Con saldo sin cobrar, el día en que la app lo manda sola a la cuenta del club. */
  autoPayoutOn: string | null;
  /** null: el club aún no ha dado de alta su cuenta de cobro. */
  account: PayoutAccountDto | null;
  /** La pasarela de cobros es la simulada: no mueve dinero de verdad. */
  simulated: boolean;
  payouts: ClubPayoutDto[];
  /** Del más reciente al más antiguo (hasta 200). */
  movements: PassMovementDto[];
}

export interface PayoutOnboardingDto {
  /** Adónde ir: el alta en la pasarela (dirección de fuera) o, si no hace falta, la página de cobros de la app. */
  url: string;
}
