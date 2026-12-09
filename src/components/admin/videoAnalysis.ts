import type { VideoAnalysisFailureCause, VideoAnalysisTimedStage } from '@/types/api';
import { formatDurationMinutes } from '@/utils/format';

/** Textos del análisis del Ojeador por dentro, para «Vídeos» del administrador. */
export const failureCauseLabels: Record<VideoAnalysisFailureCause, string> = {
  Unknown: 'Sin causa conocida',
  Setup: 'Equipo sin preparar',
  NoGpu: 'Sin GPU',
  Download: 'No bajó el vídeo',
  Crashed: 'Error del analizador',
  Hung: 'Colgado',
  TimedOut: 'Tiempo máximo',
  DamagedVideo: 'Vídeo dañado',
  BadOutput: 'Sin propuesta legible',
  ResultRejected: 'Resultado rechazado',
  Transient: 'Red o disco',
  WorkerLost: 'Trabajador perdido',
  VideoDeleted: 'Vídeo eliminado',
};

/** Qué quiere decir cada causa (para la ayuda tras el botón «i»). */
export const failureCauseHints: Record<VideoAnalysisFailureCause, string> = {
  Unknown: 'Fallos de antes de que el trabajador contara la causa.',
  Setup: 'Al equipo del analizador le falta algo: uv, la carpeta del analizador o el archivo del vídeo.',
  NoGpu: 'El analizador no ve ninguna tarjeta gráfica (torch sin CUDA).',
  Download: 'El trabajador no pudo bajar el vídeo: el enlace caducó o el archivo no está. Se reintenta.',
  Crashed: 'El analizador terminó con un error: la traza está en su salida de error.',
  Hung: 'Dejó de dar señales y se paró.',
  TimedOut: 'Superó el tiempo máximo del análisis.',
  DamagedVideo: 'Se leyeron muy pocos fotogramas: el archivo está dañado o cortado.',
  BadOutput: 'Terminó sin dejar la propuesta, o la dejó en un formato o una versión que la app no lee.',
  ResultRejected: 'El servidor no aceptó el resultado (no cabe o no se puede leer).',
  Transient: 'La red o el disco del trabajador. Se reintenta.',
  WorkerLost: 'El trabajador dejó de dar señales a medias (se cerró o se colgó el equipo).',
  VideoDeleted: 'El club eliminó el vídeo antes de empezar.',
};

export const stageLabels: Record<VideoAnalysisTimedStage, string> = {
  download: 'Bajar el vídeo y arrancar',
  models: 'Preparar',
  teams: 'Equipos',
  tracking: 'Seguimiento',
  plays: 'Jugadas',
  review: 'Repaso con IA',
  outputs: 'Propuesta',
};

/** Una etapa que el analizador cuente y esta pantalla no conozca sale con su nombre tal cual. */
export const stageLabel = (stage: string) => stageLabels[stage as VideoAnalysisTimedStage] ?? stage;

/** Lo que tardó una etapa: «40 s», «12 min», «1 h 5 min». */
export const formatStageTime = (seconds: number) =>
  seconds < 60 ? `${Math.max(0, Math.round(seconds))} s` : formatDurationMinutes(Math.round(seconds / 60));
