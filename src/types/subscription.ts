import type {
  AppointmentStatus,
  ClubLicenseDto,
  ClubStorageDto,
  IndividualLicenseDto,
  LicenseHolder,
  LicenseStatus,
  LicensingCatalogDto,
  StaffRole,
} from '@/types/api';
import type { HighlightQuotaDto } from '@/types/highlights';

// --- «Mi suscripción» (GET /api/licensing/subscription): todo lo que conlleva la licencia, del club o del técnico ---

/** Quién ocupa una licencia de técnico del club: un nombramiento de la temporada, vigente o pendiente de canjear. */
export interface SubscriptionSeatDto {
  appointmentId: string;
  teamId: string;
  teamName: string;
  /** El nombre de su cuenta si ya ha canjeado el nombramiento; si no, el que puso el club. */
  coachName: string;
  /** Su perfil, si ya ha canjeado el nombramiento. */
  coachId: string | null;
  role: StaffRole;
  /** Pending: sin canjear todavía (ocupa la plaza igual). */
  status: Extract<AppointmentStatus, 'Pending' | 'Active'>;
  validFrom: string;
  validUntil: string;
}

export interface SubscriptionHighlightsDto {
  /** Las que la licencia cubre a cada jugador a la vez. */
  perPlayer: number;
  /** Las que puede tener cada miembro del cuerpo técnico; el club se las cubre todas. */
  perStaff: number;
  /** Las de sus jugadores que cubre ahora el club. */
  players: number;
  /** Las de su cuerpo técnico que cubre ahora el club. */
  staff: number;
}

export interface ClubSubscriptionDto {
  license: ClubLicenseDto;
  /** Del primer equipo a los filiales: los que cuenta `license.staffInUse`. */
  seats: SubscriptionSeatDto[];
  highlights: SubscriptionHighlightsDto;
}

/** Un equipo del técnico dentro de la licencia de su club, con su nombramiento. */
export interface CoachSeatDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  squadId: string;
  /** Su función según el nombramiento; null si está en el cuerpo técnico sin nombramiento. */
  role: StaffRole | null;
  validFrom: string | null;
  validUntil: string | null;
}

/** Lo que le toca al técnico de la licencia de un club: nunca lo que paga el club ni el resto de su cuerpo técnico. */
export interface CoachClubCoverDto {
  clubId: string;
  clubName: string;
  status: LicenseStatus;
  /** Último día con acceso si la licencia no se renueva. */
  validUntil: string;
  daysLeft: number;
  /** La licencia del club se renueva sola: el acceso sigue después de `validUntil`. */
  renews: boolean;
  teams: CoachSeatDto[];
  /** El espacio de vídeo del club, que comparten todos sus equipos. */
  storage: ClubStorageDto;
  /** Lo que ocupan sus equipos de ese espacio, en bytes. */
  teamsUsedBytes: number;
}

export interface CoachSubscriptionDto {
  clubs: CoachClubCoverDto[];
  /** La que tiene o, sin club, la prueba que estrena; null si le cubre su club y nunca la ha tenido. */
  individual: IndividualLicenseDto | null;
  highlights: HighlightQuotaDto;
}

export interface MySubscriptionDto {
  holder: Extract<LicenseHolder, 'Club' | 'Coach'>;
  catalog: LicensingCatalogDto;
  club: ClubSubscriptionDto | null;
  coach: CoachSubscriptionDto | null;
}
