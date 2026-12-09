import type { ChoiceOption } from '@/components/ui/choice';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import type { AdminVideoDto, VideoAnalysisFailureCause, VideoAnalysisState, VideoStatus, VideoStorageInfoDto } from '@/types/api';
import { formatBytes, formatMinutes, videoPartLabels, type Tone } from '@/utils/format';
import { failureCauseLabels } from '../videoAnalysis';

/** «Vídeos» del administrador: filtros, orden, etiquetas y textos de cada vídeo, sin estado. */

/** «bucket/carpeta»: varios entornos comparten el bucket de pruebas, cada uno en su carpeta. */
export function storageLabelOf(storage: VideoStorageInfoDto | null | undefined) {
  if (!storage) return null;
  const [bucket, ...folder] = storage.location.split('/');
  return { icon: 'cloud', title: 'Cloudflare R2', place: folder.length ? `bucket ${bucket}, carpeta ${folder.join('/')}` : `bucket ${bucket}` };
}

// --- Filtros ---
export const NO_CLUB = '__none__';
export type StatusFilter = 'all' | 'ready' | 'working' | 'failed';
export const inStatus = (status: VideoStatus, f: StatusFilter) =>
  f === 'all' || (f === 'ready' ? status === 'Ready' : f === 'working' ? status === 'Uploaded' || status === 'Processing' : status === 'Failed');

export function clubOptionsOf(videos: AdminVideoDto[]): SelectOption[] {
  const names = [...new Set(videos.map((v) => v.clubName).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b, 'es'));
  const options: SelectOption[] = names.map((name) => ({ value: name, label: name }));
  if (videos.some((v) => !v.clubName)) options.push({ value: NO_CLUB, label: 'Equipos sin club' });
  return options;
}

export const statusOptionsOf = (videos: AdminVideoDto[]): ChoiceOption<StatusFilter>[] =>
  (
    [
      ['all', 'Todos'],
      ['ready', 'Listos'],
      ['working', 'En cola o comprimiendo'],
      ['failed', 'Sin comprimir'],
    ] as const
  ).map(([value, label]) => ({ value, label, count: videos.filter((v) => inStatus(v.status, value)).length }));

// --- Fallos del Ojeador: por la causa del último intento (también los que vuelven a la cola para reintentarlo) ---
export type CauseFilter = 'all' | VideoAnalysisFailureCause;

export function causeOptionsOf(failures: AdminVideoDto[]): ChoiceOption<CauseFilter>[] {
  const counts = new Map<VideoAnalysisFailureCause, number>();
  for (const v of failures) counts.set(v.analysisFailure!, (counts.get(v.analysisFailure!) ?? 0) + 1);
  const causes = [...counts.entries()].sort((a, b) => b[1] - a[1] || failureCauseLabels[a[0]].localeCompare(failureCauseLabels[b[0]], 'es'));
  return [
    { value: 'all', label: 'Todas', count: failures.length },
    ...causes.map(([cause, count]) => ({ value: cause, label: failureCauseLabels[cause], count })),
  ];
}

/** «Ojeador 2.4.0 · 3»: con qué versión fallan (los de antes de que el trabajador la dijera, sin versión). */
export function failuresByAnalyzerOf(failures: AdminVideoDto[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const v of failures) counts.set(v.analyzer ?? 'Sin versión', (counts.get(v.analyzer ?? 'Sin versión') ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
}

// --- Tabla ---
export type VideoSortKey = 'uploaded' | 'club' | 'size' | 'status' | 'views';
export const statusRank: Record<VideoStatus, number> = { Processing: 3, Uploaded: 2, Failed: 1, Ready: 0 };
export const sortOptions: SelectOption[] = [
  { value: 'uploaded', label: 'Fecha de subida' },
  { value: 'club', label: 'Club' },
  { value: 'size', label: 'Lo que ocupa' },
  { value: 'status', label: 'Estado' },
  { value: 'views', label: 'Visualizaciones' },
];

export const steps = [[], ['tight'], ['stacked']] as const;
export const t = {
  box: 'group/videos overflow-x-hidden data-[stacked]:overflow-x-auto',
  picker: 'hidden border-b border-slate-100 pb-2 group-data-[stacked]/videos:flex',
  table: 'min-w-full text-sm group-data-[stacked]/videos:block group-data-[tight]/videos:text-xs',
  head: 'text-xs text-slate-500 group-data-[stacked]/videos:hidden',
  th: 'px-2 py-2 text-left first:pl-0 last:pr-0 group-data-[tight]/videos:px-1',
  body: 'divide-y divide-slate-100 group-data-[stacked]/videos:block',
  row: 'align-top group-data-[stacked]/videos:block group-data-[stacked]/videos:py-3',
  td: 'px-2 py-2 first:pl-0 last:pr-0 group-data-[tight]/videos:px-1 group-data-[stacked]/videos:block group-data-[stacked]/videos:px-0 group-data-[stacked]/videos:py-0.5',
  title: 'min-w-[12rem] group-data-[tight]/videos:min-w-[9rem] group-data-[stacked]/videos:min-w-0',
  key: 'min-w-[10rem] max-w-[16rem] group-data-[stacked]/videos:max-w-none',
  label: 'hidden text-xs text-slate-500 group-data-[stacked]/videos:inline',
} as const;

export const statusTone: Record<VideoStatus, Tone> = { Ready: 'green', Processing: 'blue', Uploaded: 'slate', Failed: 'amber' };
export const analysisLabels: Partial<Record<VideoAnalysisState, string>> = {
  Pending: 'En cola',
  Running: 'Analizándose',
  Paused: 'En pausa',
  Ready: 'Analizado',
  Failed: 'Falló',
  Cancelled: 'Cancelado',
};
export const analysisTone: Partial<Record<VideoAnalysisState, Tone>> = { Pending: 'slate', Running: 'blue', Paused: 'amber', Ready: 'green', Failed: 'red', Cancelled: 'slate' };

export function sizeDetail(v: AdminVideoDto) {
  if (v.originalSizeBytes === null || v.originalSizeBytes <= v.sizeBytes) return null;
  return `Subido con ${formatBytes(v.originalSizeBytes)}`;
}

export function videoDetail(v: AdminVideoDto) {
  const bits = [videoPartLabels[v.part]];
  if (v.durationSeconds) bits.push(formatMinutes(v.durationSeconds));
  if (v.height) bits.push(`${v.height}p`);
  return bits.join(' · ');
}
