import type { JobEventTone, JobLiveDto, SheetDownloadStatus, SheetQueueDto, SheetQueueItemDto, SyncEventDto, SyncLeagueDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { jobState } from '@/components/admin/jobs';

/** Textos, cuentas y colores de «Descargas en directo» (LiveDownloadsPanel y sus tarjetas), sin estado. */

export type LiveTone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

// --- Tiempos

/** Lo que ha durado (o lleva) algo, hasta `toIso` o, si sigue, hasta `now`. */
export function elapsed(fromIso: string | null, now: number, toIso: string | null = null) {
  if (!fromIso) return '';
  const seconds = Math.max(0, Math.round(((toIso ? new Date(toIso).getTime() : now) - new Date(fromIso).getTime()) / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** Lo que falta desde `now` hasta `iso`. */
export function countdown(iso: string | null, now: number) {
  if (!iso) return '';
  const seconds = Math.max(0, Math.round((new Date(iso).getTime() - now) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h} h ${m} min` : m > 0 ? `${m} min ${s} s` : `${s} s`;
}

export const pct = (done: number, total: number) => (total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0);

/** El recuadro del apartado al que se acaba de ir. */
export const ringClass = (highlighted: boolean) => (highlighted ? 'ring-2 ring-brand-400 ring-offset-2 ring-offset-surface' : '');

// --- Ligas

export const stages = ['Calendario', 'Equipos', 'Partidos', 'Clasificación', 'Plantillas'];
export function stageState(league: SyncLeagueDto, stage: string) {
  if (league.status === 'done') return 'done';
  if (league.status !== 'running' || !league.stage) return 'idle';
  const current = stages.findIndex((s) => league.stage!.startsWith(s));
  const index = stages.indexOf(stage);
  if (league.stage === 'Guardando') return 'done';
  return index < current ? 'done' : index === current ? 'current' : 'idle';
}

// --- Lo último descargado

export type FeedFilter = 'changes' | 'all' | 'match' | 'team' | 'standings' | 'roster';
export const feedFilters: { value: FeedFilter; label: string }[] = [
  { value: 'changes', label: 'Novedades' },
  { value: 'all', label: 'Todo' },
  { value: 'match', label: 'Partidos' },
  { value: 'team', label: 'Equipos' },
  { value: 'standings', label: 'Clasificaciones' },
  { value: 'roster', label: 'Plantillas' },
];
export function filterFeed(all: SyncEventDto[], filter: FeedFilter) {
  const filtered = filter === 'all' ? all
    : filter === 'changes' ? all.filter((e) => e.kind !== 'match' || e.change !== 'same')
    : all.filter((e) => e.kind === filter);
  return filtered.slice(0, 120);
}
export const feedIcon: Record<SyncEventDto['kind'], string> = { match: 'futbol', team: 'shield-halved', standings: 'list-ol', roster: 'users' };

// --- Actas

export type SheetFilter = 'all' | SheetDownloadStatus;
// «Sin cerrar»: guardada con las alineaciones, pero el árbitro aún no ha cerrado el acta (la app la vuelve a pedir sola
// cada 6 horas; en cuanto se cierra, la fila pasa a «Guardada»).
export const sheetLabels: Record<SheetDownloadStatus, string> = {
  pending: 'En cola',
  downloading: 'Descargando',
  done: 'Guardada',
  provisional: 'Sin cerrar',
  missing: 'Sin publicar',
  failed: 'Error',
};
export const sheetStatuses = Object.keys(sheetLabels) as SheetDownloadStatus[];
export const sheetTone: Record<SheetDownloadStatus, LiveTone> = {
  pending: 'slate',
  downloading: 'blue',
  done: 'green',
  provisional: 'amber',
  missing: 'amber',
  failed: 'red',
};

export type SheetCounts = Record<SheetDownloadStatus, number>;
export const sheetCountsOf = (s: SheetQueueDto): SheetCounts =>
  ({ pending: s.pending, downloading: s.downloading, done: s.done, provisional: s.provisional ?? 0, missing: s.missing, failed: s.failed });

export interface SheetGroup {
  key: string;
  competition: string;
  matchday: number;
  items: SheetQueueItemDto[];
  done: number;
  open: number;
  active: boolean;
}

/** Los partidos de la cola agrupados por liga y jornada (una página de jornada de la federación sirve para todos). */
export function groupSheetQueue(all: SheetQueueItemDto[], filter: SheetFilter): SheetGroup[] {
  const items = all.filter((i) => filter === 'all' || i.status === filter);
  const map = new Map<string, { key: string; competition: string; matchday: number; items: SheetQueueItemDto[] }>();
  for (const item of items) {
    const key = `${item.competition}|${item.matchday}`;
    if (!map.has(key)) map.set(key, { key, competition: item.competition, matchday: item.matchday, items: [] });
    map.get(key)!.items.push(item);
  }
  return [...map.values()].map((g) => ({
    ...g,
    done: g.items.filter((i) => i.status === 'done' || i.status === 'provisional').length,
    open: g.items.filter((i) => i.status === 'provisional').length,
    active: g.items.some((i) => i.status === 'downloading'),
  }));
}

/** El puesto en la cola de cada partido que espera turno. */
export function queuePositions(items: SheetQueueItemDto[]) {
  const positions = new Map<string, number>();
  items.filter((i) => i.status === 'pending').forEach((item, index) => positions.set(item.matchId, index + 1));
  return positions;
}

export interface SheetState {
  tone: 'red' | 'amber' | 'blue' | 'slate';
  title: string;
  text: string;
}

/** En qué está la cola de actas: la pausa y hasta cuándo, la descarga en curso, los topes o la espera. */
export function sheetStateOf(s: SheetQueueDto, paused: string | null, now: number): SheetState {
  if (paused) {
    const when = `${countdown(paused, now)} (${formatKickoff(paused)})`;
    switch (s.pauseKind) {
      case 'rest': return { tone: 'blue' as const, title: 'Descansando', text: `Pausa entre tandas para no cargar a la federación. Sigue con una sesión nueva en ${when}.` };
      case 'session': return { tone: 'amber' as const, title: 'Sesión cerrada', text: `${s.pauseReason ?? 'La federación cerró la sesión; no es un bloqueo.'} Sigue en ${when}.` };
      case 'retry': return { tone: 'amber' as const, title: 'Reintentando', text: `${s.pauseReason ?? 'La federación devolvió una página vacía; no es un bloqueo.'} Se reintenta en ${when}.` };
      case 'error': return { tone: 'amber' as const, title: 'La federación falla', text: `${s.pauseReason ?? 'La web de la federación da error.'} Se reintenta en ${when}.` };
      case 'day': return { tone: 'amber' as const, title: 'Tope del día', text: `Se han gastado las peticiones de hoy; sigue en ${when}.` };
      case 'hour': return { tone: 'amber' as const, title: 'Tope de la hora', text: `Se han gastado las peticiones de esta hora; sigue en ${when}.` };
      case 'blocked': return { tone: 'red' as const, title: 'Bloqueada', text: `${s.pauseReason ?? 'asturfutbol.es nos ha bloqueado.'} Se reintenta en ${when}.` };
      default: return { tone: 'amber' as const, title: 'En espera', text: `Las descargas siguen en ${when}.` };
    }
  }
  if (s.downloading > 0) return { tone: 'blue' as const, title: 'Descargando', text: 'Bajando un acta de la federación.' };
  if (s.pending > 0 && s.maxPerDay > 0 && s.dayRequests >= s.maxPerDay) return { tone: 'amber' as const, title: 'Tope del día', text: 'Se han gastado las peticiones de hoy; sigue a medianoche UTC.' };
  if (s.pending > 0 && s.hourRequests >= s.maxPerHour) return { tone: 'amber' as const, title: 'Tope de la hora', text: 'Se han gastado las peticiones de esta hora; sigue en la siguiente.' };
  if (s.pending > 0) return { tone: 'blue' as const, title: 'Esperando turno', text: s.nextRequestAt ? `Siguiente petición en ${countdown(s.nextRequestAt, now)}.` : 'A la espera de la siguiente petición.' };
  return { tone: 'slate' as const, title: 'Sin cola', text: 'No hay actas pedidas por descargar.' };
}

// Solo un bloqueo de verdad sale en rojo; el descanso entre tandas es lo normal.
export const sheetAlertKind = { red: 'error', amber: 'warning', blue: 'info', slate: 'info' } as const;
export const pauseIconTone = { red: 'text-danger', amber: 'text-warning', blue: 'text-brand-500', slate: 'text-slate-400' } as const;

// --- Los demás trabajos

export const toneText = { blue: 'text-brand-500', amber: 'text-warning', slate: 'text-slate-500', green: 'text-success', red: 'text-danger' } as const;
export const eventIcon: Record<JobEventTone, string> = { success: 'circle-check', warning: 'triangle-exclamation', info: 'circle-info' };
export const eventTone: Record<JobEventTone, string> = { success: 'text-success', warning: 'text-warning', info: 'text-slate-400' };

// Las ligas y las actas tienen su propio detalle; el resto, un apartado cada uno en este orden.
const detailOrder = ['match-officials', 'league-zones', 'weekly-sheets', 'license-alerts', 'license-renewals'];
export const otherJobsOf = (jobs: JobLiveDto[]) =>
  jobs
    .filter((j) => j.job.name !== 'football-data' && j.job.name !== 'official-sheets')
    .sort((a, b) => (detailOrder.indexOf(a.job.name) + 1 || 99) - (detailOrder.indexOf(b.job.name) + 1 || 99));

/** La línea de estado de cada tarjeta de la franja de arriba. */
export function tileText(live: JobLiveDto, sheets: SheetQueueDto | null, now: number) {
  const { job } = live;
  if (job.running && job.progress) return [job.progress.current, job.progress.total ? `${job.progress.done}/${job.progress.total}` : null].filter(Boolean).join(' · ') || 'En marcha';
  if (job.running) return live.startedAt ? `En marcha desde hace ${elapsed(live.startedAt, now)}` : 'En marcha';
  const state = jobState(job).label;
  if (job.name === 'official-sheets' && sheets && sheets.pending + sheets.downloading > 0) return `${state} · ${sheets.pending + sheets.downloading} en cola`;
  return state;
}
