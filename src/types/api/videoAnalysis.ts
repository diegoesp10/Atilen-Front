import type { VideoPart } from './common';
import type { MatchSheetDto } from './squads';
import type { VideoStatus } from './videos';

// --- Análisis de los vídeos ---

/**
 * Estado del análisis de un vídeo: NotRequested (el vídeo está listo pero nadie lo ha pedido), WaitingForVideo (se está
 * comprimiendo: el análisis empieza solo al acabar), Pending (en cola), Running, Ready, Failed o Cancelled (lo paró el
 * cuerpo técnico; se puede volver a pedir) o Paused (en pausa: si se estaba analizando espera donde iba sin perder
 * nada; si estaba en cola no se empieza).
 */
export type VideoAnalysisState = 'NotRequested' | 'WaitingForVideo' | 'Pending' | 'Running' | 'Ready' | 'Failed' | 'Cancelled' | 'Paused';

/** Etapas del análisis, en orden: cargar los modelos, separar los equipos, seguir a jugadores y balón, sacar las jugadas, repasar la propuesta y escribir lo que sale. */
export type VideoAnalysisStage = 'models' | 'teams' | 'tracking' | 'plays' | 'review' | 'outputs';

/** Lo que está haciendo ahora el analizador; cada dato puede faltar según la etapa. */
export interface VideoAnalysisLive {
  // Una etapa que la web aún no conoce llega tal cual; `string & {}` no se come las conocidas al autocompletar.
  stage: VideoAnalysisStage | (string & {});
  /** El analizador ya se ha detenido de verdad (no solo se ha pedido la pausa). */
  paused: boolean;
  /** Segundo del vídeo por el que va, y el tramo que analiza. */
  videoSecond?: number | null;
  fromSecond?: number | null;
  toSecond?: number | null;
  frames?: number | null;
  framesTotal?: number | null;
  playersOnScreen?: number | null;
  playersTracked?: number | null;
  ballSeenPct?: number | null;
  calibratedPct?: number | null;
  /** Fotogramas por segundo que procesa y cuántas veces el tiempo real va. */
  fps?: number | null;
  speed?: number | null;
  remainingSeconds?: number | null;
  teamSamples?: number | null;
  teamSamplesTarget?: number | null;
  /** Colores medios de las dos equipaciones (#rrggbb) en cuanto se separan. */
  colors?: string[] | null;
  touches?: number | null;
  events?: number | null;
  pausedSeconds?: number | null;
}

export interface VideoAnalysisLogEntry {
  at: string;
  text: string;
}

/** Datos de equipo que salen del vídeo y se aceptan uno a uno. */
export type VideoTeamField = 'Possession' | 'Shots' | 'ShotsOnTarget' | 'Corners' | 'ThrowIns' | 'GoalKicks' | 'Fouls' | 'Offsides';

export interface VideoAnalysisQualityDto {
  frames: number;
  /** % de fotogramas analizados con el balón a la vista. */
  ballFramesPct: number;
  /** % de fotogramas con el campo calibrado (sin él no salen tercios, fueras, tiros ni córners). */
  calibratedFramesPct: number;
  analyzedSeconds: number;
  lowBall: boolean;
  lowCalibration: boolean;
  /** Medidas del campo con las que se calibró: las del club local o, si no las ha apuntado, las genéricas (120 × 70). */
  pitchLengthM: number | null;
  pitchWidthM: number | null;
  genericPitch: boolean;
  /** % de los fotogramas del tramo que se pudieron leer del archivo; null en análisis anteriores al dato. */
  readFramesPct: number | null;
  /** No se leyó al menos el 95 %: archivo dañado o cortado, la propuesta sale de menos. */
  lowRead: boolean;
  /** % del tramo con el balón en juego (sin fueras, faltas, saques ni cambios); null antes de Ojeador 2.3.0. */
  inPlayPct?: number | null;
  /** % del tiempo en juego con el balón visto; con él se decide lowBall cuando lo hay. */
  ballSeenInPlayPct?: number | null;
  /** % del tiempo en juego con la trayectoria del balón (visto o en un hueco corto seguido con la cámara). */
  ballTrackedInPlayPct?: number | null;
}

/** Uno de los dos equipos que separa el analizador por su equipación: él no sabe cuál es el del club. */
/** Confianza de la posesión: el analizador la mide solo sobre el tiempo con balón. Con Low se enseña, pero no se vuelca al acta. */
export type VideoPossessionConfidence = 'Low' | 'Medium' | 'High';

export interface VideoAnalysisTeamDto {
  index: number;
  /** Lado del acta oficial que tiene este equipo según los dorsales; null si no se sabe. */
  side: 'Home' | 'Away' | null;
  /** Color medio de la equipación (#rrggbb). */
  color: string | null;
  players: number;
  possessionPct: number | null;
  /** null en análisis anteriores al dato. */
  possessionConfidence: VideoPossessionConfidence | null;
  /** % del tramo con balón visto o interpolado, sobre el que se midió la posesión. */
  possessionBallPct: number | null;
  shots: number;
  shotsOnTarget: number;
  corners: number;
  throwIns: number;
  goalKicks: number;
  /** Con el acta oficial cerrada, como mucho los suyos. */
  goals: number;
  /** Faltas que comete: el juego se para con el balón en el campo y un jugador de este equipo estaba a menos de 5 m del que lo tenía. */
  fouls: number;
  /** Fueras de juego que le pitan. */
  offsides: number;
  /** Cuándo pasó cada uno en el vídeo; null en análisis anteriores a Ojeador 2.1.2. */
  moments: VideoTeamMoments | null;
}

export interface VideoPlayerActions {
  shots: number;
  shotsOnTarget: number;
  goals: number;
  saves: number;
  recoveries: number;
  ballLosses: number;
  passesCompleted: number;
  passesAttempted: number;
  touches: number;
  /** Faltas que comete (sí tienen casilla en el acta). */
  fouls: number;
  /** Faltas que recibe y fueras de juego: solo se enseñan. */
  foulsReceived: number;
  offsides: number;
  /** Del portero (Ojeador 2.2.0): balones que pone en juego desde su área. No son pases y no tienen casilla en el acta. */
  distributions: number;
}

/**
 * Segundo del vídeo (desde el principio del archivo, con una décima) de cada acción del jugador, en orden: los mismos
 * filtros que sus contadores, uno por acción. Llega desde Ojeador 2.1.2; null en análisis anteriores.
 */
export interface VideoPlayerMoments {
  shots: number[];
  /** Los tiros de shots que fueron a puerta. */
  shotsOnTarget: number[];
  goals: number[];
  saves: number[];
  recoveries: number[];
  /** Todas las pérdidas; las que fueron un pase al rival están también en passesFailed, con el mismo segundo. */
  ballLosses: number[];
  passesCompleted: number[];
  passesFailed: number[];
  fouls: number[];
  foulsReceived: number[];
  offsides: number[];
  /** Los saques del portero; vacío antes de Ojeador 2.2.0. */
  distributions: number[];
}

/** Lo mismo para un equipo: el segundo del vídeo de cada tiro, gol, córner, saque, falta y fuera de juego (Ojeador 2.1.2). */
export interface VideoTeamMoments {
  shots: number[];
  shotsOnTarget: number[];
  goals: number[];
  corners: number[];
  throwIns: number[];
  goalKicks: number[];
  fouls: number[];
  offsides: number[];
}

/** Jugador seguido por el analizador («tracklet»): se corta al perderlo de vista, así que un jugador puede tener varios. */
export interface VideoAnalysisPlayerDto {
  tracklet: number;
  team: number;
  goalkeeper: boolean;
  /** Recorte del jugador; hay que pedirlo con la sesión iniciada. */
  cropUrl: string | null;
  minutesVisible: number;
  from: string;
  to: string;
  distanceM: number;
  shirtNumber: number | null;
  proposal: VideoPlayerActions;
  /** Ficha a la que se asignó la última vez que se volcó. */
  squadPlayerId: string | null;
  /** Nombre del jugador con ese dorsal en el acta oficial. */
  sheetName: string | null;
  /** Parte de las lecturas que dicen ese dorsal (0-1). */
  shirtConfidence: number | null;
  /** Ficha que por el dorsal y el acta oficial es este jugador; null si no se sabe o es del rival. */
  suggestedSquadPlayerId: string | null;
  /** Minutos que jugó según el acta oficial cerrada (por descarte: sin cambio, el partido entero); null sin acta cerrada o sin identificar. */
  sheetMinutes: number | null;
  /** Cuándo pasó cada acción en el vídeo; null en análisis anteriores a Ojeador 2.1.2. */
  moments: VideoPlayerMoments | null;
}

export interface VideoAnalysisPartDto {
  videoId: string;
  part: VideoPart;
  title: string;
  videoStatus: VideoStatus;
  videoProgress: number;
  /** Duración del vídeo en segundos, cuando se conoce: el análisis tarda unos dos tercios de eso. */
  durationSeconds: number | null;
  state: VideoAnalysisState;
  progress: number;
  error: string | null;
  requestedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  /** Nombre del analizador que analizó el vídeo (p. ej. «Ojeador»). */
  analyzerName: string | null;
  analyzerVersion: string | null;
  /** Modelos con los que se analizó (arquitectura, entrenamiento, motor y huella de cada uno, separados por « · »); solo para el administrador. */
  weights: string | null;
  quality: VideoAnalysisQualityDto | null;
  teams: VideoAnalysisTeamDto[];
  /** Cuál de los dos equipos (0 o 1) dijo el cuerpo técnico que era el suyo la última vez que volcó. */
  ourTeam: number | null;
  appliedAt: string | null;
  players: VideoAnalysisPlayerDto[];
  /** Lo que está haciendo ahora el analizador (Running o Paused); null si aún no ha contado nada. */
  live: VideoAnalysisLive | null;
  liveAt: string | null;
  /** Lo que ha ido sabiendo en esta pasada (últimas 40 líneas, de la más antigua a la más reciente). */
  log: VideoAnalysisLogEntry[] | null;
  pausedAt: string | null;
  /** Segundos en pausa en esta pasada (no cuentan en lo que tarda). */
  pausedSeconds: number;
  /** En pausa a medias (el analizador espera donde iba); false si se pausó en cola o el analizador se reinició: al reanudar empieza desde el principio. */
  pausedMidway: boolean;
  /** Cada jugador es una persona identificada por el dorsal leído en el vídeo y cruzado con el acta oficial; false: cada línea es un tramo seguido. */
  identified: boolean;
  /** El equipo (0 o 1) que por los dorsales es el de la plantilla; null si no se sabe. */
  suggestedOurTeam: number | null;
  /** Segundos con jugadores a la vista sin identificar, por equipo. */
  unidentifiedSeconds: Record<string, number> | null;
  /** Formato del archivo que se reproduce (para ver cada acción en su momento). */
  contentType: string | null;
}

export interface MatchVideoAnalysisDto {
  /** Se pueden pedir análisis en este servidor; los atiende el analizador que esté en marcha (si no hay ninguno, esperan en cola). */
  enabled: boolean;
  /** Club propietario o cuerpo técnico vigente; el administrador solo lo ve. */
  canManage: boolean;
  videos: VideoAnalysisPartDto[];
  /** Algún analizador ha dado señales en los últimos 2 minutos; si no, lo que está en cola no avanza. */
  analyzerOnline: boolean;
  /** Última señal de un analizador; null si nunca ha habido ninguno. */
  analyzerSeenAt: string | null;
  /** El acta oficial está cerrada: al volcar, los minutos (por descarte), la titularidad, los goles y las tarjetas salen de ella. */
  officialSheetClosed: boolean;
  /** El acta oficial ya está publicada pero el árbitro aún no la ha cerrado: hasta que la cierre no se puede completar con ella. */
  officialSheetProvisional?: boolean;
  /** Huella de lo que se ve: mientras la de …/video-analysis/stamp sea la misma, no hace falta volver a pedir el análisis. */
  stamp: string;
}

export interface VideoAnalysisStampDto {
  stamp: string;
}

export interface ApplyVideoAnalysisRequest {
  videos: { videoId: string; ourTeam: number; players: { tracklet: number; squadPlayerId: string }[] }[];
  teamFields: VideoTeamField[];
  /** true para confirmar que se sobrescriben los datos del acta que el vídeo cambiaría. */
  overwrite: boolean;
  /** Con el acta oficial cerrada, completar minutos, titulares, goles y tarjetas con ella (también de los que no salen en el vídeo). */
  fillFromOfficialSheet: boolean;
}

export interface ApplyVideoAnalysisResultDto {
  sheet: MatchSheetDto;
  analysis: MatchVideoAnalysisDto;
  teamValuesWritten: number;
  linesWritten: number;
  playersWithoutChanges: number;
  /** Líneas creadas o cambiadas solo con el acta oficial: jugaron, pero el vídeo no los identificó o no se asignaron. */
  linesFromOfficialSheet: number;
}
