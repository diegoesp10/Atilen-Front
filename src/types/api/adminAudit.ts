// Registro de actividad del administrador (GET /api/admin/audit).

export type AuditAction =
  | 'AdminChange'
  | 'AdminSignIn'
  | 'AdminSignInFailed'
  | 'PasswordChanged'
  | 'PasswordReset'
  | 'DataExported'
  | 'DeletionRequested'
  | 'DeletionCancelled'
  | 'AccountDeleted'
  | 'PasskeyAdded'
  | 'PasskeyRemoved'
  | 'LicenseCheckoutStarted'
  | 'LicensePaid'
  | 'LicensePaymentFailed'
  | 'LicenseRenewalChanged'
  | 'LicenseRenewalCancelled'
  | 'LicenseRenewalResumed'
  | 'LicenseAddOnsChanged'
  | 'PassGiven'
  | 'PassRevoked'
  | 'PassRedeemed'
  | 'PassRequestApproved'
  | 'PassRequestRejected'
  | 'PassPricesChanged'
  | 'PayoutRequested'
  | 'PayoutAccountStarted'
  | 'AppointmentCreated'
  | 'AppointmentChanged'
  | 'AppointmentEnded'
  | 'AppointmentRedeemed'
  | 'ClubTeamAdded'
  | 'ClubTeamRemoved';

export type AuditActorKind = 'System' | 'Admin' | 'Club' | 'Coach' | 'Player';

export interface AuditEntryDto {
  id: number;
  occurredAt: string;
  action: AuditAction;
  actionLabel: string;
  actorKind: AuditActorKind;
  actorKindLabel: string;
  /** Club, técnico o jugador que lo hizo; «Administración» o «Atilen» (un trabajo programado, la pasarela de pago). */
  actorName: string;
  clubId: string | null;
  clubName: string | null;
  summary: string;
  /** Lo técnico: en los cambios del administrador, el método, la ruta y sus valores. */
  detail: string | null;
}

export interface AuditActionOptionDto {
  value: AuditAction;
  label: string;
  group: string;
}

export interface AuditClubDto {
  id: string;
  name: string;
}

export interface AuditLogDto {
  entries: AuditEntryDto[];
  /** Cuántas cumplen el filtro (las de esta página son como mucho pageSize). */
  total: number;
  page: number;
  pageSize: number;
  actions: AuditActionOptionDto[];
  clubs: AuditClubDto[];
}

export interface AuditLogFilters {
  from: string | null;
  to: string | null;
  action: AuditAction | null;
  actorKind: AuditActorKind | null;
  clubId: string | null;
  q: string | null;
  page: number;
  pageSize: number;
}
