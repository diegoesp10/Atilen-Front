import type { AccountType } from './common';

// --- Administración: trabajos en segundo plano y llamadas a webs externas (/jobs) ---

export type JobRunStatus = 'running' | 'succeeded' | 'partial' | 'failed' | 'paused' | 'interrupted';

export interface JobRunDto {
  id: string;
  job: string;
  manual: boolean;
  status: JobRunStatus;
  startedAt: string;
  finishedAt: string | null;
  summary: string | null;
  errors: string[];
  requests: number;
  /** Datos de las ligas: «Jornada en curso (21 oct – 28 oct)», «Temporada completa»… */
  scope: string | null;
  /** Entorno que la hizo (en las descargas, el que tenía el bloqueo). */
  environment?: string | null;
  /** Qué ha hecho el administrador con sus errores (o con su fallo, si no dejó mensajes); null si siguen pendientes. */
  errorsReview?: JobErrorsReview | null;
  errorsReviewedAt?: string | null;
}

export type JobErrorsReview = 'seen' | 'solved';

export interface JobRunsReviewedDto {
  updated: number;
}

export type SyncScopeKind = 'CurrentRound' | 'DateRange' | 'FullSeason';

export interface FootballSyncSettingsDto {
  scheduledScope: SyncScopeKind;
  daysBack: number;
  daysAhead: number;
  rostersInRound: boolean;
  fullSyncEveryDays: number;
  roundFrom: string;
  roundTo: string;
  lastFullSyncAt: string | null;
  nextFullSyncAt: string | null;
  competitions: { id: string; name: string; category: string; tier: number; group: string | null }[];
  updatedAt: string;
}

export type UpdateFootballSyncRequest = Pick<FootballSyncSettingsDto, 'scheduledScope' | 'daysBack' | 'daysAhead' | 'rostersInRound' | 'fullSyncEveryDays'>;

export interface RunFootballSyncRequest {
  scope: SyncScopeKind;
  from: string | null;
  to: string | null;
  competitionIds: string[];
  includeRosters: boolean;
  /** Encolar las actas de la federación de los partidos ya jugados del alcance (se bajan a su ritmo: 20/h, 60/día). */
  includeSheets: boolean;
  /** Solo con la temporada completa: una temporada pasada («2025/2026») para los precedentes de la previa; null = la actual. */
  season?: string | null;
}

// --- Administración: descargas en directo ---

export type SyncLeagueStatus = 'pending' | 'running' | 'done' | 'failed';

export interface SyncLeagueDto {
  name: string;
  status: SyncLeagueStatus;
  /** Fase en curso: Calendario, Equipos, Partidos, Clasificación, Plantillas (3/18), Guardando. */
  stage: string | null;
  teams: number;
  matches: number;
  played: number;
  standings: number;
  roster: number;
  error: string | null;
}

export interface SyncTeamRefDto {
  id: string;
  name: string;
  crestUrl: string | null;
}

export interface SyncEventDto {
  id: number;
  at: string;
  kind: 'match' | 'team' | 'standings' | 'roster';
  league: string;
  text: string;
  home: SyncTeamRefDto | null;
  away: SyncTeamRefDto | null;
  homeGoals: number | null;
  awayGoals: number | null;
  matchday: number | null;
  kickoffAt: string | null;
  matchId: string | null;
  /** new / updated / same (partidos) o new (equipos). */
  change: 'new' | 'updated' | 'same' | null;
}

export interface SyncLiveDto {
  running: boolean;
  scope: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  summary: string | null;
  done: number;
  total: number;
  current: string | null;
  leagues: SyncLeagueDto[];
  feed: SyncEventDto[];
  errors: string[];
}

/** provisional: guardada con las alineaciones, pero el árbitro aún no ha cerrado el acta (se vuelve a pedir sola). */
export type SheetDownloadStatus = 'pending' | 'downloading' | 'done' | 'provisional' | 'missing' | 'failed';

export interface SheetQueueItemDto {
  matchId: string;
  status: SheetDownloadStatus;
  competition: string;
  matchday: number;
  kickoffAt: string;
  home: SyncTeamRefDto;
  away: SyncTeamRefDto;
  homeGoals: number | null;
  awayGoals: number | null;
  detail: string | null;
  attempts: number;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  /** Solo en provisional: la última vez que se pidió el acta a la federación. */
  sheetCheckedAt?: string | null;
  /** Solo en provisional: desde cuándo toca volver a pedirla (última consulta + 6 h). */
  sheetNextCheckAt?: string | null;
}

export type PauseKind = 'rest' | 'session' | 'retry' | 'blocked' | 'error' | 'hour' | 'day';

export interface SheetQueueDto {
  pending: number;
  downloading: number;
  done: number;
  missing: number;
  failed: number;
  pausedUntil: string | null;
  /** Por qué espera: descanso entre tandas, sesión cortada (no es bloqueo), bloqueo, error de la web o tope de peticiones. */
  pauseKind: PauseKind | null;
  pauseReason: string | null;
  hourRequests: number;
  maxPerHour: number;
  dayRequests: number;
  /** 0 = sin tope diario. */
  maxPerDay: number;
  nextRequestAt: string | null;
  burstRequests: number;
  maxPerBurst: number | null;
  requestsNeeded: number;
  estimatedFinishAt: string | null;
  items: SheetQueueItemDto[];
  /** Actas guardadas que el árbitro aún no ha cerrado (la app las vuelve a pedir hasta que se cierran). */
  provisional?: number;
}

/** Una sesión abierta (un inicio de sesión: la misma cuenta en dos dispositivos son dos). */
export interface PresenceSessionDto {
  sessionId: string;
  userId: string;
  accountType: AccountType;
  name: string;
  email: string | null;
  /** El equipo del jugador, los de las plantillas del técnico o los del club. */
  teams: string | null;
  /** Página de la web en la que está. */
  path: string | null;
  /** «Chrome · Windows», «Safari · iPhone». */
  device: string;
  /** online: señales en los últimos 150 segundos; idle: en los últimos 30 minutos. */
  status: 'online' | 'idle';
  startedAt: string;
  lastSeenAt: string;
}

export interface PresenceOverviewDto {
  online: number;
  idle: number;
  clubs: number;
  coaches: number;
  players: number;
  /** Sesiones que cumplen la búsqueda (se devuelven como mucho 500, las más recientes). */
  matching: number;
  sessions: PresenceSessionDto[];
  generatedAt: string;
}

export interface LiveDownloadsDto {
  football: SyncLiveDto;
  sheets: SheetQueueDto;
  generatedAt: string;
  /** Todos los trabajos en segundo plano (también ligas y actas) con su estado, su avance y lo último que han tocado. */
  jobs: JobLiveDto[];
}

/** La federación está en pausa: el trabajo de las actas sigue solo a esa hora; lanzarlo antes lo deja pedido para entonces. */
export interface JobPauseDto {
  until: string;
  kind: PauseKind | null;
  reason: string | null;
}

export interface JobDto {
  name: string;
  title: string;
  description: string;
  intervalMinutes: number | null;
  enabled: boolean;
  running: boolean;
  nextRunAt: string | null;
  progress: { current: string | null; done: number; total: number } | null;
  lastRun: JobRunDto | null;
  /** Día y hora fijos («Los lunes a las 7:00»); null si va por intervalo. */
  schedule?: string | null;
  pause: JobPauseDto | null;
  /** Descarga de las webs a la base de datos reales: solo la hace el entorno que tiene el bloqueo. */
  realData?: boolean;
  /** Lo ejecuta otro proceso (el servicio de vídeo) cuando le llega trabajo: sin horario ni lanzamiento a mano. */
  external?: boolean;
}

export type JobEventTone = 'info' | 'success' | 'warning';

export interface JobEventDto {
  id: number;
  at: string;
  text: string;
  tone: JobEventTone;
  home: SyncTeamRefDto | null;
  away: SyncTeamRefDto | null;
  matchId: string | null;
}

/** Un trabajo en directo: su estado y lo último que ha tocado en la ejecución en curso o en la última desde que arrancó la API. */
export interface JobLiveDto {
  job: JobDto;
  startedAt: string | null;
  feed: JobEventDto[];
}

export interface ScrapeSourceDto {
  provider: string;
  hourRequests: number | null;
  maxPerHour: number | null;
  dayRequests: number | null;
  maxPerDay: number | null;
  pausedUntil: string | null;
  nextRequestAt: string | null;
  last24h: number;
  failed24h: number;
  lastRequestAt: string | null;
  pauseKind: PauseKind | null;
  pauseReason: string | null;
  burstRequests: number;
  maxPerBurst: number | null;
  burstRestMinutes: number | null;
}

export interface ScrapeRequestDto {
  id: number;
  at: string;
  provider: string;
  method: string;
  url: string;
  statusCode: number | null;
  durationMs: number;
  error: string | null;
  jobRunId: string | null;
}

export interface JobsOverviewDto {
  jobs: JobDto[];
  sources: ScrapeSourceDto[];
  runs: JobRunDto[];
  requests: ScrapeRequestDto[];
  generatedAt: string;
  /** Quién descarga ahora los datos reales (la base que comparten todos los entornos); null si nadie. */
  ingester?: RealDataIngesterDto | null;
}

export interface RealDataIngesterDto {
  environment: string;
  machine: string;
  since: string;
  heartbeatAt: string;
  /** Es este mismo proceso. */
  thisProcess: boolean;
  /** Este entorno puede descargar cuando el otro pare. */
  thisEnvironmentCanIngest: boolean;
}
