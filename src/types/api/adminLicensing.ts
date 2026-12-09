import type { BillingInterval, LicenseHolder, LicenseItem, PaymentStatus } from './licensing';

// --- Administración: precios y prueba de las licencias (en la base de datos) ---

export interface LicensePriceSettingsDto {
  item: LicenseItem;
  monthlyPriceCents: number;
  yearlyPriceCents: number;
  stripeMonthlyPriceId: string | null;
  stripeYearlyPriceId: string | null;
}

export interface LicensingSettingsDto {
  currency: string;
  trialDays: number;
  /** Técnicos que admite la prueba. */
  trialStaffSeats: number;
  /** Licencias de técnico que puede tener un club como mucho. */
  maxStaffSeats: number;
  /** Días antes del fin de una licencia que no se renueva en los que se avisa al club (vacío = sin avisos). */
  expiryAlertDays: number[];
  prices: LicensePriceSettingsDto[];
  /** Pasarela del entorno ('mock' o 'stripe'): viene de la configuración y no se edita. */
  provider: string;
  updatedAt: string;
  /** GB de vídeo que incluye la licencia de club (también en la prueba). */
  includedStorageGb: number;
  /** GB de cada ampliación del espacio. */
  storagePackGb: number;
  /** Ampliaciones del espacio por equipo como mucho. */
  maxStoragePacks: number;
  /** Jugadas destacadas que la licencia de club cubre a cada jugador a la vez. */
  highlightsPerPlayer: number;
  /** Jugadas por cuenta como mucho: el cuerpo técnico, o el jugador con su licencia individual. */
  highlightsPerAccount: number;
}

export type UpdateLicensingSettingsRequest = Pick<
  LicensingSettingsDto,
  | 'currency'
  | 'trialDays'
  | 'trialStaffSeats'
  | 'maxStaffSeats'
  | 'expiryAlertDays'
  | 'prices'
  | 'includedStorageGb'
  | 'storagePackGb'
  | 'maxStoragePacks'
  | 'highlightsPerPlayer'
  | 'highlightsPerAccount'
>;

// --- Administración: licencias y cobros de todos los clubes ---

export type AdminLicenseState = 'trial' | 'trial-plan' | 'active' | 'grace' | 'unpaid' | 'cancelled' | 'trial-ended';

export interface AdminLicenseDto {
  id: string;
  /** La licencia de un club o la individual de un jugador o un entrenador. */
  holder: LicenseHolder;
  holderId: string;
  /** El club, o el jugador o el entrenador de la individual. */
  holderName: string;
  /** Equipos que cubre la licencia de club: el primer equipo y sus filiales (vacío en la individual). */
  teamNames: string[];
  state: AdminLicenseState;
  hasAccess: boolean;
  contracted: boolean;
  interval: BillingInterval | null;
  autoRenew: boolean;
  nextInterval: BillingInterval | null;
  /** Licencias de técnico contratadas. */
  staffSeats: number;
  nextStaffSeats: number | null;
  trialEndsOn: string;
  paidUntil: string | null;
  renewsOn: string | null;
  nextChargeCents: number | null;
  owedCents: number;
  owedSince: string | null;
  paidCents: number;
  lastPaymentAt: string | null;
  provider: string | null;
  /** Ampliaciones del espacio de vídeo contratadas. */
  storagePacks: number;
  nextStoragePacks: number | null;
  /** Espacio de vídeo de todos los equipos del club (0 en la individual) y lo que ocupan sus vídeos. */
  storageLimitBytes: number;
  storageUsedBytes: number;
  /** Equipos que paga la licencia de club (0 en la individual). */
  teams: number;
  nextTeams: number | null;
}

export interface AdminLicensePaymentDto {
  id: string;
  holder: LicenseHolder;
  holderName: string;
  kind: 'Subscription' | 'Renewal' | 'StaffSeats' | 'StoragePacks' | 'Teams';
  interval: BillingInterval;
  /** Licencias de técnico de la suscripción con este pago. */
  staffSeats: number;
  /** Ampliaciones de espacio de la suscripción con este pago. */
  storagePacks: number;
  /** Equipos de la suscripción con este pago. */
  teams: number;
  amountCents: number;
  periodPriceCents: number;
  status: PaymentStatus;
  provider: string;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
}

export interface LicensesOverviewDto {
  summary: {
    total: number;
    trial: number;
    paying: number;
    grace: number;
    unpaid: number;
    inactive: number;
    owedCents: number;
    collectedCents: number;
    monthlyRecurringCents: number;
    pendingCheckouts: number;
  };
  licenses: AdminLicenseDto[];
  payments: AdminLicensePaymentDto[];
  currency: string;
  today: string;
  /** Pasarela en uso: mock (simulada, con simulador) o stripe. */
  provider: string;
}
