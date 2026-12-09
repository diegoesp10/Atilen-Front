import type { HighlightKind } from '../highlights';
import type { VideoPart } from './common';
import type { VideoStatus } from './videos';

// --- Espacio de vídeo de los equipos del club ---

/**
 * Espacio de vídeo de un equipo: lo que incluye cada equipo (también en la prueba) más sus ampliaciones, que contrata el
 * club, contra lo que ocupan sus vídeos, sus jugadas recortadas y lo que reservan sus subidas en curso. GB decimales, como
 * factura R2.
 */
export interface TeamStorageDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  /** Ampliaciones de este equipo (valen con la licencia contratada). */
  packs: number;
  limitBytes: number;
  usedBytes: number;
  freeBytes: number;
  /** Ya no le cabe nada: hasta liberar espacio o ampliarlo, su cuerpo técnico no puede subir vídeos. */
  full: boolean;
}

/** El espacio de vídeo de los equipos de un club: cada equipo tiene el suyo; los totales suman los de todos. */
export interface ClubStorageDto {
  /** GB que incluye cada equipo. */
  includedGb: number;
  packGb: number;
  /** Ampliaciones que paga la licencia en el periodo en curso (las de todos los equipos). */
  packs: number;
  /** Ampliaciones de la próxima renovación si se han quitado. */
  nextPacks: number | null;
  limitBytes: number;
  usedBytes: number;
  freeBytes: number;
  /** Algún equipo ya no tiene sitio. */
  full: boolean;
  /** El de cada equipo, en el orden en que se vincularon al club. */
  teams: TeamStorageDto[];
}

export interface ClubStorageTeamDto {
  teamId: string;
  teamName: string;
  teamCrestUrl: string | null;
  videos: number;
  sizeBytes: number;
  /** Lo que reservan sus subidas en curso. */
  uploadingBytes: number;
  /** Lo que ocupan las jugadas destacadas recortadas de sus vídeos. */
  highlightBytes: number;
  /** Cuántos recortes de jugadas cuentan en su espacio (cada uno una vez, aunque lo tengan varias cuentas). */
  highlights: number;
}

/** Un recorte de jugada que cuenta en el espacio de su equipo: un MP4 corto aparte del partido. */
export interface ClubStorageClipDto {
  clipId: string;
  teamId: string;
  teamName: string;
  videoId: string;
  matchId: string;
  squadId: string;
  /** El nombre que le puso quien la guardó (el del cuerpo técnico si la tiene); null si solo va en notas a árbitros. */
  title: string | null;
  kind: HighlightKind | null;
  /** «Local vs Visitante». */
  matchTitle: string;
  kickoffAt: string | null;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  /** Lo que ocupa su archivo: una vez aunque la tengan varias cuentas. */
  sizeBytes: number;
  staffCopies: number;
  playerCopies: number;
  refereeNotes: number;
  /** Ya se borró el vídeo del que sale: la jugada sigue y sigue ocupando. */
  videoDeleted: boolean;
  createdAt: string;
}

export interface ClubClipTicketDto {
  clipId: string;
  ticket: string;
  expiresAt: string;
}

export interface ClubStorageVideoDto {
  videoId: string;
  matchId: string;
  squadId: string;
  teamId: string;
  teamName: string;
  /** «Local vs Visitante dd-mm-aaaa». */
  title: string;
  part: VideoPart;
  status: VideoStatus;
  /** Lo que ocupa ahora (comprimido, si ya se ha comprimido). */
  sizeBytes: number;
  /** Lo que ocupaba al subirlo, si se ha comprimido. */
  originalSizeBytes: number | null;
  kickoffAt: string | null;
  uploadedAt: string;
  uploadedBy: string;
}

export interface ClubStorageUploadDto {
  uploadId: string;
  matchId: string;
  teamId: string;
  teamName: string;
  part: VideoPart;
  /** Lo que ocupará al terminar: ya cuenta en el espacio. */
  sizeBytes: number;
  receivedBytes: number;
  expiresAt: string;
  uploadedBy: string;
}

export interface ClubStorageReportDto {
  summary: ClubStorageDto;
  teams: ClubStorageTeamDto[];
  videos: ClubStorageVideoDto[];
  uploads: ClubStorageUploadDto[];
  /** Cada recorte de jugada que cuenta en el espacio de su equipo, del que más ocupa al que menos. */
  clips: ClubStorageClipDto[];
  /** Jugadas destacadas recortadas de los vídeos del club (las guardan el cuerpo técnico y los jugadores). */
  highlights: number;
  /** Lo que ocupan: cuentan en el espacio aunque se borre el vídeo del que salen. */
  highlightBytes: number;
}

export interface ClubStorageCheckTeamDto {
  teamId: string;
  teamName: string;
  expectedBytes: number;
  storedBytes: number;
}

export interface ClubStorageCheckIssueDto {
  videoId: string;
  title: string;
  teamName: string;
  expectedBytes: number;
  storedBytes: number | null;
}

/** Comprobación con el almacén (Cloudflare R2): lo que ocupa de verdad cada equipo. */
export interface ClubStorageCheckDto {
  provider: string;
  videos: number;
  matching: number;
  storedBytes: number;
  teams: ClubStorageCheckTeamDto[];
  missing: ClubStorageCheckIssueDto[];
  sizeMismatch: ClubStorageCheckIssueDto[];
  /** Archivos de la carpeta del club que no son de ningún vídeo (no cuentan en su espacio). */
  extraFiles: number;
  extraBytes: number;
  checkedAt: string;
}
