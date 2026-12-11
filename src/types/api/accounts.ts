import type { ClubDto } from './clubs';
import type { AccountType, AppointmentStatus, CompetitionLevel, Position, SquadVisibility, StaffRole } from './common';
import type { StaffDisciplineDto } from './squads';

// --- Cuentas ---

export interface RegisterRequest {
  email: string;
  password: string;
  /** La misma contraseña otra vez: el servidor comprueba que coinciden. */
  confirmPassword: string;
  /** Cuerpo técnico y club. Los jugadores no lo mandan: su nombre es el de la ficha del código. */
  displayName: string | null;
  accountType: AccountType;
  /** Jugadores, opcional: si falta se toma la posición de la ficha. */
  position: Position | null;
  birthDate: string | null;
  /** Cuerpo técnico: código de acceso del club. Jugadores: código personal de su ficha. Sin club (independent), nada. */
  accessCode: string | null;
  /**
   * Jugador o entrenador sin club: sin código; el jugador da su nombre y su posición, el entrenador su nombre. Empieza
   * con un mes de prueba de la licencia individual y puede entrar en un club más adelante con el código que le den.
   */
  independent?: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  /** La nueva otra vez: el servidor comprueba que coinciden. */
  confirmNewPassword: string;
}

/** Último cambio de contraseña; nextChangeAt es desde cuándo se puede volver a cambiar (null: ya se puede). */
export interface PasswordStatusDto {
  changedAt: string | null;
  nextChangeAt: string | null;
  canChange: boolean;
}

/** «¿Has olvidado tu contraseña?»: el email de la cuenta. */
export interface ForgotPasswordRequest {
  email: string;
}

/** De quién es el enlace del correo, si aún vale. */
export interface PasswordResetLinkDto {
  email: string;
}

/** La contraseña nueva con el enlace del correo: token es lo que va detrás de # en el enlace. */
export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  /** La nueva otra vez: el servidor comprueba que coinciden. */
  confirmNewPassword: string;
}

/** «Darme de baja»: la contraseña de la cuenta lo confirma. */
export interface RequestAccountDeletionRequest {
  password: string;
}

/** Baja pedida: la cuenta se borra en dueAt (a los 30 días); hasta entonces se puede cancelar entrando. */
export interface AccountDeletionDto {
  dueAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  /** Mantener la sesión iniciada en este navegador (por defecto sí); sin ella, se cierra al cerrar el navegador. */
  rememberMe?: boolean;
}

/** Plantilla a la que está vinculado un jugador. */
export interface PlayerSquadDto {
  squadId: string;
  squadPlayerId: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamCrestUrl: string | null;
  competitionId: string;
  competitionName: string;
  competitionLevel: CompetitionLevel;
  seasonId: string;
  seasonLabel: string;
  shirtNumber: number | null;
  visibility: SquadVisibility;
  /** Su ficha en la plantilla publicada del equipo (para enlazar su ficha pública). */
  rosterEntryId: string | null;
}

export interface PlayerDto {
  id: string;
  displayName: string;
  position: Position;
  birthDate: string | null;
  squad: PlayerSquadDto | null;
  /** Foto subida por el propio jugador (recortada, fondo transparente). */
  photoUrl: string | null;
  /** Su perfil completo se ve desde fuera de su club (con sesión). */
  publicProfile: boolean;
}

export interface SquadSummaryDto {
  id: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamCrestUrl: string | null;
  competitionId: string;
  competitionName: string;
  competitionLevel: CompetitionLevel;
  seasonId: string;
  seasonLabel: string;
  visibility: SquadVisibility;
  playersCount: number;
  staffCount: number;
  /** Rol del técnico autenticado en esta plantilla (null si no forma parte del staff). */
  myRole: StaffRole | null;
}

/** Nombramiento visto por el técnico. */
export interface CoachAppointmentDto {
  id: string;
  clubName: string;
  teamId: string;
  teamName: string;
  seasonId: string;
  seasonLabel: string;
  competitionName: string;
  role: StaffRole;
  validFrom: string;
  validUntil: string;
  status: AppointmentStatus;
  squadId: string | null;
}

export interface CoachDto {
  id: string;
  displayName: string;
  /** Plantillas con nombramiento vigente. */
  squads: SquadSummaryDto[];
  appointments: CoachAppointmentDto[];
  /** Foto que ha subido el propio técnico; null si no tiene. */
  photoUrl?: string | null;
}

/** Perfil de un técnico para cualquier cuenta con sesión. */
export interface CoachProfileDto {
  id: string;
  displayName: string;
  photoUrl: string | null;
  /** true si es el perfil de la cuenta que lo mira: solo entonces se puede cambiar la foto. */
  isMe: boolean;
  /** Equipos que dirige o ha dirigido, los vigentes primero. */
  teams: CoachTeamDto[];
  /** Balance de todos sus equipos mientras estuvo con ellos (cada partido una vez). */
  summary?: CoachSummaryDto | null;
  /** Desde cuándo tiene la cuenta verificada (aceptó el correo del alta); null si no lo está. */
  verifiedAt?: string | null;
  /** Sus titulaciones: todas si es tu perfil; si no, solo las públicas. Lo que cursa primero y luego lo más reciente. */
  qualifications?: CoachQualificationDto[] | null;
}

export type QualificationKind = 'CoachingLicense' | 'OfficialStudies' | 'Postgraduate' | 'Course' | 'Other';

/** Titulación de un miembro del cuerpo técnico, como en un currículum. Atilen no comprueba que sea verdad. */
export interface CoachQualificationDto {
  id: string;
  kind: QualificationKind;
  kindLabel: string;
  title: string;
  /** Dónde la hizo (escuela, federación, universidad...). */
  institution: string | null;
  startYear: number | null;
  /** Año en que la obtuvo; null si la está cursando o no lo ha puesto. */
  endYear: number | null;
  inProgress: boolean;
  details: string | null;
  /** Sale en su perfil para cualquier cuenta con sesión (en las de otro, siempre true). */
  isPublic: boolean;
  /** Quien vea su perfil puede abrir el documento. */
  showsDocument: boolean;
  /** Documento que la acredita; null si no tiene o su dueño no lo enseña. */
  document: QualificationDocumentDto | null;
}

export interface QualificationDocumentDto {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  /** Se abre con la sesión iniciada (httpBlob). */
  url: string;
}

/** Lo que escribe el técnico al añadir o cambiar una titulación. */
export interface QualificationRequest {
  kind: QualificationKind;
  title: string;
  institution: string | null;
  startYear: number | null;
  endYear: number | null;
  inProgress: boolean;
  details: string | null;
  isPublic: boolean;
  showsDocument: boolean;
}

export interface CoachSummaryDto {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  /** Porcentajes sobre los partidos jugados; null sin partidos. */
  winPct: number | null;
  drawPct: number | null;
  lossPct: number | null;
  pointsPerMatch: number | null;
  /** Media de la posición en la clasificación de sus equipos (una por equipo y temporada); null si ninguno la tiene. */
  averagePosition: number | null;
  /** Equipos y temporadas que entran en la posición media. */
  rankedTeams: number;
}

export interface CoachTeamRecordDto {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface CoachTeamDto {
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamCrestUrl: string | null;
  clubName: string;
  competitionName: string;
  seasonLabel: string;
  role: StaffRole;
  validFrom: string;
  validUntil: string;
  /** true mientras el nombramiento está vigente. */
  current: boolean;
  /** Plantilla de ese equipo en esa temporada (privada: solo la abren quienes tienen acceso). */
  squadId: string | null;
  /** Día en que dejó el equipo antes de acabar su nombramiento (el club se lo retiró); null si lo cumplió o sigue. */
  leftOn?: string | null;
  /** Partidos del equipo mientras estuvo con él (del inicio del nombramiento hasta que lo dejó, acabó o hoy). */
  record?: CoachTeamRecordDto | null;
  /** Posición en la clasificación de esa competición y temporada (la actual o la última conocida); null sin clasificación. */
  position?: number | null;
  /** Equipos de esa clasificación. */
  teamsInTable?: number | null;
  /** Actas públicas guardadas de los partidos del equipo en ese tiempo que traen cuerpo técnico. */
  officialSheets?: number;
  /** En cuántas de esas actas figura él (por su nombre). */
  officialAppearances?: number;
  /** Cómo lo apunta la federación en el acta («Entrenador», «2º Entrenador», «Delegado»...); null si no figura. */
  officialRole?: string | null;
  /** En el equipo actual: sus tarjetas de la temporada y cómo llega al próximo partido; null en los anteriores. */
  discipline?: StaffDisciplineDto | null;
}

export interface AccountDto {
  type: AccountType;
  player: PlayerDto | null;
  coach: CoachDto | null;
  club: ClubDto | null;
  /**
   * Jugador sin plantilla o entrenador sin ninguna plantilla vigente: trabaja por su cuenta, sin club (seguimiento y, el
   * entrenador, biblioteca, planificación y previas), con la licencia individual.
   */
  independent: boolean;
  /** Desde cuándo está verificada la cuenta (aceptó el correo del alta); null mientras no lo acepte. */
  verifiedAt?: string | null;
}

/** A qué correo se ha mandado el enlace para verificar la cuenta. */
export interface VerificationEmailDto {
  email: string;
}

/** La cuenta que se acaba de verificar con el enlace del correo. */
export interface AccountVerifiedDto {
  type: AccountType;
  name: string;
  verifiedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  account: AccountDto;
}

/**
 * Entrar con huella o cara (passkeys): el reto, que vale una vez y 5 minutos, y las opciones de WebAuthn en JSON para el
 * navegador (las de navigator.credentials.create() al dar de alta un dispositivo, las de get() al entrar).
 */
export interface PasskeyOptionsDto<TOptions> {
  challengeId: string;
  options: TOptions;
}

/** Un dispositivo que puede entrar en la cuenta con huella o cara. Nada biométrico: eso no sale nunca del dispositivo. */
export interface PasskeyDto {
  /** El de la credencial, en base64url. */
  id: string;
  name: string;
  createdAt: string;
  /** Sincronizada en su nube (iCloud, Google…): sirve también en los demás dispositivos de esa cuenta. */
  synced: boolean;
}

export interface PasskeySignInRequest {
  challengeId: string;
  credential: unknown;
  /** Como en «Entrar»: mantener la sesión iniciada en este navegador. */
  rememberMe: boolean;
}

export interface PasskeyRegistrationRequest {
  challengeId: string;
  credential: unknown;
  /** Para reconocerlo en la lista; vacío, «Mi dispositivo». Hasta 60 caracteres. */
  name?: string | null;
}
