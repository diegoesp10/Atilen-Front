import type { AppointmentStatus, StaffRole } from './common';
import type { LicenseStatus } from './licensing';

// --- Clubes ---

export interface ClubSquadDto {
  squadId: string;
  teamId: string;
  seasonId: string;
}

export interface ClubTeamDto {
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamCrestUrl: string | null;
  competitionId: string | null;
  competitionName: string | null;
  seasonId: string | null;
  seasonLabel: string | null;
  seasonEndsOn: string | null;
  squadId: string | null;
  activeAppointments: number;
  /** Jugadores en activo en la plantilla de esta temporada (0 sin plantilla). */
  activePlayers: number;
  /** Estado de la licencia del club, que cubre a este equipo. */
  license: LicenseStatus;
  /** Último día con acceso a los datos privados del equipo. */
  licenseValidUntil: string;
}

/** Nombramiento visto por el club: el código de acceso solo llega mientras está pendiente. */
export interface AppointmentDto {
  id: string;
  teamId: string;
  teamName: string;
  seasonId: string;
  seasonLabel: string;
  coachName: string;
  email: string | null;
  role: StaffRole;
  accessCode: string | null;
  status: AppointmentStatus;
  coachId: string | null;
  coachDisplayName: string | null;
  redeemedAt: string | null;
  validFrom: string;
  validUntil: string;
  createdAt: string;
}

export interface ClubDto {
  id: string;
  name: string;
  /** Equipos que cubre la licencia del club: el primer equipo y sus filiales. */
  teams: ClubTeamDto[];
  appointments: AppointmentDto[];
  /** Filiales del mismo club que aún no están vinculados (solo en GET /api/clubs/me y al vincular o quitar). */
  availableFilials: ClubFilialDto[];
  /** Desde cuándo está verificado en Atilen (insignia junto a su nombre); null si no lo está. */
  verifiedAt?: string | null;
  /** Su web y sus redes sociales, que salen en la ficha pública de sus equipos. */
  socialLinks?: ClubSocialLinksDto | null;
}

/** Respuesta de vincular o quitar un equipo: el club y lo cobrado al momento por el equipo nuevo (0 en la prueba o al quitar). */
export interface ClubTeamsChangeDto {
  club: ClubDto;
  chargedNowCents: number;
}

/** La web del club y sus redes sociales, cada una en su dirección https (null si no la ha puesto). */
export interface ClubSocialLinksDto {
  website: string | null;
  instagram: string | null;
  x: string | null;
  facebook: string | null;
  tikTok: string | null;
  youTube: string | null;
}

export interface ClubFilialDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  competitionName: string | null;
}

/** Club del catálogo del proveedor (primer equipo + filiales): es la lista de la que se elige el nombre al darse de alta. */
export interface ClubCatalogDto {
  name: string;
  registered: boolean;
  teams: ClubCatalogTeamDto[];
  crestUrl?: string | null;
  /** Desde cuándo está verificado el club; null si no tiene cuenta o no está verificado. */
  verifiedAt?: string | null;
}

export interface ClubCatalogTeamDto {
  id: string;
  name: string;
  competitionName: string | null;
}

/** Resultado de cambiar el escudo de un equipo: la nueva crestUrl lleva versión para invalidar la caché. */
export interface TeamCrestImportDto {
  teamId: string;
  teamName: string;
  crestUrl: string;
  contentType: string;
  bytes: number;
}

export interface CreateAppointmentRequest {
  teamId: string;
  coachName: string;
  email: string | null;
  role: StaffRole;
  validUntil: string | null;
}
