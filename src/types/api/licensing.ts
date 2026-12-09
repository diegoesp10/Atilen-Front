import type { ClubStorageDto } from './storage';

// --- Licencia del club (primer equipo y filiales) ---

export type LicenseStatus = 'Trial' | 'Active' | 'Expired';
export type PaymentStatus = 'Pending' | 'Paid' | 'Cancelled' | 'Failed';
/** Lo que se cobra: la licencia de club y, aparte, cada licencia de técnico; o la individual de un jugador o un entrenador. */
export type LicenseItem = 'Club' | 'StaffSeat' | 'IndividualPlayer' | 'IndividualCoach' | 'StoragePack' | 'Team';
/** De quién es la licencia: de un club o de una persona (jugador o entrenador), para sus propias herramientas. */
export type LicenseHolder = 'Club' | 'Player' | 'Coach';
export type BillingInterval = 'Monthly' | 'Yearly';

/** Equipo que cubre la licencia del club, con su cuerpo técnico (los técnicos salen de la bolsa del club). */
export interface LicensedTeamDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  squadId: string | null;
  /** Técnicos de la temporada (vigentes o pendientes de canjear). */
  staffCount: number;
}

/**
 * Licencia de club (todas las funciones para el club) más lo que paga aparte: cada equipo, sus licencias de técnico y las
 * ampliaciones del espacio de vídeo de cada equipo.
 */
export interface ClubLicenseDto {
  clubId: string;
  clubName: string;
  status: LicenseStatus;
  trialEndsOn: string;
  paidUntil: string | null;
  validUntil: string;
  daysLeft: number;
  /** true una vez contratada la licencia de club; antes, la prueba. */
  contracted: boolean;
  interval: BillingInterval | null;
  autoRenew: boolean;
  /** Cambio de facturación pedido para la próxima renovación. */
  nextInterval: BillingInterval | null;
  /** Licencias de técnico contratadas: la bolsa del club para todos sus equipos. */
  staffSeats: number;
  /** Técnicos que quedarán en la próxima renovación si se ha pedido reducirlos. */
  nextStaffSeats: number | null;
  /** Técnicos que admite ahora: los de la prueba mientras no se ha contratado; después, los contratados. */
  staffLimit: number;
  /** Técnicos con nombramiento vigente o pendiente en todos los equipos del club. */
  staffInUse: number;
  /** Equipos que paga la licencia en el periodo en curso (cada uno va aparte, con su espacio de vídeo). */
  billedTeams: number;
  /** Equipos que se pagarán desde la próxima renovación si se ha quitado alguno. */
  nextBilledTeams: number | null;
  /** Día del próximo cobro, si se renueva. */
  renewsOn: string | null;
  renewalPriceCents: number | null;
  /** Equipos cubiertos (para un técnico o un jugador, solo los suyos). */
  teams: LicensedTeamDto[];
  /** Espacio de vídeo de cada equipo (para un técnico, solo el de sus equipos). */
  storage: ClubStorageDto;
}

/** Respuesta de un cambio de técnicos o de espacio: la licencia y lo cobrado al momento (0 en la prueba o sin añadir). */
export interface ClubLicenseChangeDto {
  license: ClubLicenseDto;
  chargedNowCents: number;
}

export interface LicensePriceDto {
  monthlyPriceCents: number;
  yearlyPriceCents: number;
}

/**
 * Licencia individual de un jugador o un entrenador: sus herramientas propias (seguimiento y, el entrenador, biblioteca,
 * planificación y previas) cuando no le cubre la de un club. Nunca abre lo interno de ningún equipo.
 */
export interface IndividualLicenseDto {
  licenseId: string;
  holder: LicenseHolder;
  holderName: string;
  status: LicenseStatus;
  trialEndsOn: string;
  paidUntil: string | null;
  /** Último día con acceso (fin de la prueba o de lo pagado). */
  validUntil: string;
  daysLeft: number;
  /** true una vez contratada; antes, la prueba. */
  contracted: boolean;
  interval: BillingInterval | null;
  autoRenew: boolean;
  nextInterval: BillingInterval | null;
  renewsOn: string | null;
  renewalPriceCents: number | null;
  /** Precio de la licencia individual de esta cuenta, al mes y al año. */
  price: LicensePriceDto;
  /** Ahora le cubre la licencia de su club: mientras siga en un equipo con licencia, no necesita la individual. */
  coveredByClub: boolean;
}

export interface LicensingCatalogDto {
  /** Licencia de club: la cuenta del club y sus herramientas. */
  club: LicensePriceDto;
  /** Cada licencia de técnico. */
  staffSeat: LicensePriceDto;
  currency: string;
  trialDays: number;
  /** Técnicos que admite la prueba. */
  trialStaffSeats: number;
  /** Licencias de técnico que puede tener un club como mucho. */
  maxStaffSeats: number;
  renewalGraceDays: number;
  /** «mock» = pago simulado, sin cobro real. */
  provider: string;
  /** Licencia individual de un jugador sin club: su seguimiento de equipos y jugadores. */
  individualPlayer: LicensePriceDto;
  /** Licencia individual de un entrenador sin club: biblioteca, planificación, seguimiento y previas. */
  individualCoach: LicensePriceDto;
  /** Cada ampliación del espacio de vídeo de un equipo. */
  storagePack: LicensePriceDto;
  /** GB de vídeo que incluye cada equipo, también en la prueba. */
  includedStorageGb: number;
  storagePackGb: number;
  maxStoragePacks: number;
  /** Jugadas destacadas que la licencia de club cubre a cada jugador a la vez. */
  highlightsPerPlayer: number;
  /** Jugadas que puede tener una cuenta como mucho: el cuerpo técnico, o el jugador con su licencia individual. */
  highlightsPerAccount: number;
  /** Cada equipo del club (del primer equipo a la cantera), aparte de la licencia de club. */
  team: LicensePriceDto;
  /** Equipos que lleva la licencia de club sin pagarse aparte (el primero). */
  includedTeams: number;
}

export interface LicensingStatusDto {
  /** La cuenta pertenece a algún equipo con licencia vigente (prueba o pagada). */
  licensed: boolean;
  /** Club: la suya. Técnico o jugador: las de los clubes de sus equipos. */
  licenses: ClubLicenseDto[];
  catalog: LicensingCatalogDto;
  /** Puede usar sus herramientas propias: por la licencia de su club o por la individual. */
  accountLicensed: boolean;
  /** Licencia individual del jugador o del entrenador; null para clubes y para quien nunca la ha necesitado. */
  individual: IndividualLicenseDto | null;
}

export interface LicenseCheckoutDto {
  sessionId: string;
  url: string;
  /** De quién es la licencia que se paga: un club, o un jugador o un entrenador (la individual). */
  holder: LicenseHolder;
  /** El club, o el jugador o el entrenador de la licencia individual. */
  holderName: string;
  /** Equipos que cubre la licencia de club: el primer equipo y sus filiales (vacío en la individual). */
  teamNames: string[];
  interval: BillingInterval;
  /** Licencias de técnico que se contratan con la de club. */
  staffSeats: number;
  /** Lo que se cobra hoy (0 si aún queda prueba o periodo pagado). */
  amountCents: number;
  periodPriceCents: number;
  firstChargeOn: string;
  currency: string;
  provider: string;
  status: PaymentStatus;
  /** Avisos de la pasarela de esta licencia desde que se abrió el pago (la cola de eventos). */
  events: PaymentEventDto[] | null;
  /** Ampliaciones de espacio que pasan a la suscripción nueva (las ya pagadas). */
  storagePacks: number;
  /** Equipos del club que paga la licencia (0 en la individual). */
  teams: number;
}

export type PaymentEventStatus = 'pending' | 'processed' | 'ignored' | 'failed';

/** Aviso de la pasarela en la cola: webhook de Stripe o evento de la simulada (mismo formato). */
export interface PaymentEventDto {
  id: string;
  provider: string;
  externalId: string;
  type: string;
  status: PaymentEventStatus;
  attempts: number;
  receivedAt: string;
  processedAt: string | null;
  nextAttemptAt: string | null;
  error: string | null;
  licenseId: string | null;
  /** Dueño de la licencia: el club, o la persona con su tipo de cuenta. */
  holderName: string | null;
  summary: string | null;
}

export type SimulatedPaymentOutcome = 'Succeeded' | 'Declined' | 'InsufficientFunds' | 'ExpiredCard' | 'AuthenticationFailed';
export type SimulatedLicenseEvent = 'RenewalPaid' | 'RenewalFailed' | 'SubscriptionDeleted';

export interface SimulatedPaymentDto {
  succeeded: boolean;
  /** Código de rechazo como el de Stripe. */
  declineCode: string | null;
  message: string;
}
