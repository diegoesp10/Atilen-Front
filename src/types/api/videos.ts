import type { AccountType, VideoAccessLevel, VideoPart } from './common';

// --- Vídeos ---

/** Uploaded (en cola para comprimir), Processing, Ready o Failed. Se ve y se descarga en todos: hasta Ready se sirve el original. */
export type VideoStatus = 'Uploaded' | 'Processing' | 'Ready' | 'Failed';

/** Estado y avance de un vídeo que se está comprimiendo (GET /api/matches/{id}/videos/progress). */
export interface MatchVideoProgressDto {
  id: string;
  status: VideoStatus;
  progress: number;
}

export interface MatchVideoDto {
  id: string;
  matchId: string;
  squadId: string;
  teamId: string;
  teamName: string;
  part: VideoPart;
  /** Siempre el nombre del partido: «Local vs Visitante dd-mm-aaaa» (con la parte si va en dos). */
  title: string;
  fileName: string;
  contentType: string;
  /** Lo que ocupa; solo para quien lo subió (null para los demás). */
  sizeBytes: number | null;
  uploadedAt: string;
  uploadedBy: string;
  access: VideoAccessLevel;
  canWatch: boolean;
  /** El club y el cuerpo técnico vigente, o un pase con descarga. */
  canDownload: boolean;
  canDelete: boolean;
  status: VideoStatus;
  /** Avance de la compresión en %, mientras está en Processing. */
  progress: number;
  /** Lo que ocupaba el archivo subido, cuando se ha sustituido por el comprimido; solo para quien lo subió. */
  originalSizeBytes: number | null;
  durationSeconds: number | null;
  /** Alto en píxeles (1080 = Full HD) cuando se conoce. */
  height: number | null;
  /** Por qué no se pudo comprimir (solo para el club y el cuerpo técnico). */
  processingError: string | null;
  /**
   * Cuántas personas distintas lo han visto (sin quien lo subió ni el club del equipo, que no cuentan); null si quien
   * mira no puede verlo.
   */
  views: number | null;
  /** Quien lo subió y el club del equipo ven quién lo ha visto; los demás, solo cuántos. */
  canSeeViewers: boolean;
}

/** Sesión de subida por trozos (reanudable mientras no caduque). */
export interface VideoUploadDto {
  uploadId: string;
  squadId: string;
  matchId: string;
  part: VideoPart;
  fileName: string;
  sizeBytes: number;
  chunkSize: number;
  totalChunks: number;
  receivedBytes: number;
  /** Índice del siguiente trozo que espera la API. */
  nextChunk: number;
  complete: boolean;
  expiresAt: string;
}

export interface BeginVideoUploadRequest {
  part: VideoPart;
  /** Solo para reanudar y por su extensión: el vídeo se llama como el partido. */
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface VideoTicketDto {
  videoId: string;
  ticket: string;
  expiresAt: string;
}

/** Lo que responde el servicio de vídeo al apuntar una visualización: cuántas personas lo han visto ya. */
export interface VideoViewCountDto {
  videoId: string;
  views: number;
}

/** Una persona que ha visto un vídeo, para quien lo subió y el club del equipo. */
export interface VideoViewerDto {
  name: string;
  kind: AccountType;
  /** Lo vio con un pase del partido (no es de la plantilla). */
  viaPass: boolean;
  firstViewedAt: string;
  lastViewedAt: string;
  /** Veces que lo ha visto: volver a verlo cuenta otra vez pasada media hora desde la última. */
  times: number;
}

export interface VideoViewersDto {
  videoId: string;
  views: number;
  viewers: VideoViewerDto[];
}
