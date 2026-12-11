import type { JobRunDto, JobsOverviewDto, ScrapeRequestDto, ScrapeSourceDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { pendingReview } from '@/components/admin/jobs';

/** Apartados, textos y cuentas de la página del administrador (/jobs), sin estado. */

export type AdminTab = 'jobs' | 'live' | 'preview' | 'presence' | 'licenses' | 'passes' | 'audit' | 'videos' | 'invitations' | 'moderation' | 'analytics' | 'cookies' | 'injuries' | 'federation' | 'email';
export const adminTabs: { value: AdminTab; label: string }[] = [
  { value: 'jobs', label: 'Trabajos y scrapeos' },
  { value: 'live', label: 'Descargas en directo' },
  { value: 'preview', label: 'Aciertos de la previa' },
  { value: 'presence', label: 'Gente en sesión' },
  { value: 'licenses', label: 'Licencias y cobros' },
  { value: 'passes', label: 'Histórico de pases' },
  { value: 'audit', label: 'Registro de actividad' },
  { value: 'videos', label: 'Vídeos' },
  { value: 'invitations', label: 'Clubes e invitaciones' },
  { value: 'moderation', label: 'Moderación' },
  { value: 'analytics', label: 'Uso de la web' },
  { value: 'cookies', label: 'Cookies' },
  { value: 'injuries', label: 'Lesiones' },
  { value: 'federation', label: 'Federación' },
  { value: 'email', label: 'Correo' },
];

/** Apartado de la URL (/jobs?apartado=licenses, el enlace de los correos al administrador); si no existe, el primero. */
export function adminTabOf(value: unknown): AdminTab {
  return adminTabs.find((t) => t.value === value)?.value ?? 'jobs';
}

export const EXPIRED_SESSION = 'La sesión de administrador ha caducado. Vuelve a entrar.';

/** Ejecuciones con errores (o fallidas) sin marcar como vistas ni solucionadas: las de la lista y la última de cada trabajo. */
export function pendingRunsOf(data: JobsOverviewDto | null): JobRunDto[] {
  const all = new Map((data?.runs ?? []).map((r) => [r.id, r]));
  for (const job of data?.jobs ?? []) if (job.lastRun) all.set(job.lastRun.id, job.lastRun);
  return [...all.values()].filter(pendingReview);
}

/** Los datos reales (ligas, partidos, actas oficiales) los descarga un solo entorno a la vez y los demás los copian. */
export function ingesterNotice(data: JobsOverviewDto | null) {
  const current = data?.ingester;
  if (!data) return null;
  if (!current) return { tone: 'amber' as const, text: 'Ahora no los descarga ningún entorno: se actualizarán en cuanto arranque uno que pueda descargar.' };
  const since = formatKickoff(current.since);
  if (current.thisProcess) return { tone: 'green' as const, text: `Los descarga este entorno (${current.environment}) desde ${since}.` };
  return {
    tone: 'blue' as const,
    text: `Los descarga ${current.environment} desde ${since}; este entorno los copia cada pocos minutos${current.thisEnvironmentCanIngest ? ' y tomará el relevo si ese entorno se para' : ''}.`,
  };
}

/** Uso del límite de peticiones (0-100), siempre dentro de la barra. */
export const usage = (used: number | null, max: number | null) => (used === null || !max ? 0 : Math.min(100, (used / max) * 100));

/** De dónde salió una llamada: bajo demanda o de qué ejecución (y si se lanzó a mano). */
export function requestOrigin(request: ScrapeRequestDto, runsById: Map<string, JobRunDto>, jobTitles: Map<string, string>) {
  if (!request.jobRunId) return 'Bajo demanda';
  const run = runsById.get(request.jobRunId);
  if (!run) return 'Ejecución antigua o borrada';
  return `${jobTitles.get(run.job) ?? run.job}${run.manual ? ' (a mano)' : ''}`;
}

export const statusClass = (code: number | null) =>
  code === null ? 'text-danger' : code >= 500 || code === 403 || code === 429 ? 'text-danger' : code >= 300 ? 'text-warning' : 'text-success';

export const sourceTitle = (source: ScrapeSourceDto) =>
  ({ asturfutbol: 'asturfutbol.es (actas)', futbolasturiano: 'futbolasturiano.es (datos)', escudos: 'Escudos' } as Record<string, string>)[source.provider] ?? source.provider;

export const time = (iso: string | null) => (iso ? Date.parse(iso) : null);
