import type { VideoPart } from './common';
import type { VideoAnalysisStage, VideoAnalysisState } from './videoAnalysis';
import type { VideoStatus } from './videos';

// --- Vídeos en el panel del administrador (servicio de vídeo, /media/admin/videos) ---

/** Dónde se guardan los vídeos: siempre Cloudflare R2. */
export interface VideoStorageInfoDto {
  provider: 'r2';
  /** El bucket de R2 y, si la tiene, la carpeta del entorno («bucket/carpeta»). */
  location: string;
  /** El navegador pide el archivo directamente al almacén con un enlace firmado (R2). */
  directLinks: boolean;
}

export interface AdminVideoDto {
  id: string;
  matchId: string;
  squadId: string;
  /** «Local vs Visitante dd-mm-aaaa», con la parte si va en dos. */
  title: string;
  /** Club con cuenta del equipo; null si el equipo no es de ningún club. */
  clubName: string | null;
  teamName: string;
  /** El técnico o el club que lo subió. */
  uploadedBy: string;
  part: VideoPart;
  /** video/mp4 o video/webm (el original, hasta que se comprime). */
  contentType: string;
  status: VideoStatus;
  progress: number;
  sizeBytes: number;
  originalSizeBytes: number | null;
  durationSeconds: number | null;
  height: number | null;
  uploadedAt: string;
  /** Personas distintas que lo han visto. */
  views: number;
  /** Estado del análisis del Ojeador; null si nunca se pidió. */
  analysis: VideoAnalysisState | null;
  /** Ruta del archivo dentro de la carpeta de vídeos o del bucket. */
  storageKey: string;
  processingError: string | null;
  /** Por qué falló el análisis (el último intento, también si vuelve a la cola); null si no ha fallado. */
  analysisFailure: VideoAnalysisFailureCause | null;
  /** «Ojeador 2.4.0»: el que lo analizó o, si falló, el que lo intentó (si el trabajador lo dijo). */
  analyzer: string | null;
}

/** Por qué no se pudo analizar un vídeo (para contar qué falla más). */
export type VideoAnalysisFailureCause =
  | 'Unknown'
  | 'Setup'
  | 'NoGpu'
  | 'Download'
  | 'Crashed'
  | 'Hung'
  | 'TimedOut'
  | 'DamagedVideo'
  | 'BadOutput'
  | 'ResultRejected'
  | 'Transient'
  | 'WorkerLost'
  | 'VideoDeleted';

/** Etapas del análisis tal como se apuntan sus tiempos: las del analizador y, antes, bajar el vídeo y arrancarlo. */
export type VideoAnalysisTimedStage = VideoAnalysisStage | 'download';

export interface AdminVideoAnalysisStageDto {
  // Una etapa que la web aún no conoce llega tal cual; `string & {}` no se come las conocidas al autocompletar.
  stage: VideoAnalysisTimedStage | (string & {});
  /** Lo que tardó, sin contar las pausas; en la etapa en curso, lo que lleva. */
  seconds: number;
  current: boolean;
}

export interface AdminVideoAnalysisDiagnosticsDto {
  attempt: number;
  capturedAt: string;
  /** La salida de error del analizador, sin las rutas de su equipo. */
  text: string;
}

/** El análisis de un vídeo por dentro (solo el administrador). */
export interface AdminVideoAnalysisDto {
  analysisId: string;
  videoId: string;
  status: VideoAnalysisState;
  progress: number;
  attempts: number;
  analyzer: string | null;
  failureCause: VideoAnalysisFailureCause | null;
  error: string | null;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  pausedSeconds: number;
  workerId: string | null;
  /** Lo que tardó cada etapa del último intento; si falló, la última es en la que falló. */
  stages: AdminVideoAnalysisStageDto[];
  /** La salida de error del último intento fallido; null si no la hay. */
  diagnostics: AdminVideoAnalysisDiagnosticsDto | null;
}

export interface AdminVideosDto {
  storage: VideoStorageInfoDto;
  videos: AdminVideoDto[];
  totalBytes: number;
  /** Lo ahorrado al comprimir. */
  savedBytes: number;
  /** Subidas por trozos sin cerrar. */
  uploadsInProgress: number;
  uploadBytes: number;
}

export interface StoredVideoFileDto {
  key: string;
  sizeBytes: number;
  lastModified: string;
  /** Lleva más de 24 horas sin vídeo: ya se puede borrar. */
  canDelete: boolean;
}

export interface MissingVideoFileDto {
  videoId: string;
  matchId: string;
  title: string;
  storageKey: string;
  uploadedAt: string;
}

/** Revisión del almacén: archivos sin vídeo (sobrantes) y vídeos sin archivo. */
export interface VideoStorageCheckDto {
  storage: VideoStorageInfoDto;
  files: number;
  filesBytes: number;
  orphans: StoredVideoFileDto[];
  orphanBytes: number;
  missing: MissingVideoFileDto[];
  checkedAt: string;
}

export interface DeleteOrphanVideoFilesResultDto {
  deleted: number;
  freedBytes: number;
  /** Las que no se borraron: ya no estaban, ahora tienen vídeo o son de las últimas 24 horas. */
  skipped: string[];
}
