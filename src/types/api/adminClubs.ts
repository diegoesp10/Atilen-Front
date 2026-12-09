// --- Administración: clubes con cuenta e invitaciones de la beta ---

export interface RegistrationOptionsDto {
  clubInviteRequired: boolean;
}

export type ClubInvitationStatus = 'available' | 'used' | 'expired' | 'revoked';

export interface ClubInvitationDto {
  id: string;
  code: string;
  note: string | null;
  status: ClubInvitationStatus;
  createdAt: string;
  expiresAt: string | null;
  usedAt: string | null;
  clubName: string | null;
  revokedAt: string | null;
  teamId: string | null;
}

/** Club del buscador de invitaciones: sus equipos, la cuenta si ya la tiene y su invitación. teamId se manda al crearla. */
export interface InvitationClubDto {
  name: string;
  teamId: string;
  teams: { id: string; name: string; competitionName: string | null }[];
  registeredAs: string | null;
  invitation: ClubInvitationDto | null;
}

/** Club con cuenta, para que el administrador lo verifique o le quite la verificación. */
export interface AdminClubDto {
  id: string;
  name: string;
  /** Primer equipo del club (enlace a su ficha); null si no tiene ninguno vinculado. */
  teamId: string | null;
  crestUrl: string | null;
  teamNames: string[];
  registeredAt: string;
  /** Desde cuándo está verificado; null si no lo está. */
  verifiedAt: string | null;
}

/** Para qué club es una invitación de la beta (en el alta va fijado). */
export interface ClubInvitationLookupDto {
  code: string;
  clubName: string | null;
}
