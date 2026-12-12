import { computed, type Ref } from 'vue';
import { useSort } from '@/composables/useSort';
import { runStatusLabels as statusLabels } from '@/components/admin/jobs';
import type { JobRunDto, JobsOverviewDto, ScrapeRequestDto, ScrapeSourceDto } from '@/types/api';
import { requestOrigin, sourceTitle, time } from './jobsView';

export type SourceSortKey = 'web' | 'hour' | 'day' | 'state' | 'last24h' | 'last';
export type RunSortKey = 'started' | 'job' | 'status' | 'duration' | 'requests' | 'summary';
export type RequestSortKey = 'at' | 'web' | 'code' | 'ms' | 'origin' | 'url';

/**
 * El orden de las tres tablas de «Trabajos y scrapeos» (webs externas, ejecuciones y últimas llamadas). Vive en la
 * página y no en cada tabla para que se conserve al ir a otro apartado y volver.
 */
export function useJobsTables(data: Ref<JobsOverviewDto | null>, jobTitles: Ref<Map<string, string>>, runsById: Ref<Map<string, JobRunDto>>) {
  const sources = useSort<ScrapeSourceDto, SourceSortKey>(
    computed(() => data.value?.sources ?? []),
    {
      web: (s) => sourceTitle(s),
      hour: (s) => (s.maxPerHour ? s.hourRequests : null),
      day: (s) => (s.maxPerDay ? s.dayRequests : null),
      // En pausa, esperando turno y disponible: primero lo que frena las descargas.
      state: (s) => (s.pausedUntil ? 0 : s.nextRequestAt ? 1 : 2),
      last24h: (s) => s.last24h,
      last: (s) => time(s.lastRequestAt),
    },
    'web',
    { desc: false, ascendingFirst: ['web', 'state'] },
  );

  const runs = useSort<JobRunDto, RunSortKey>(
    computed(() => data.value?.runs ?? []),
    {
      started: (r) => Date.parse(r.startedAt),
      job: (r) => jobTitles.value.get(r.job) ?? r.job,
      status: (r) => statusLabels[r.status],
      duration: (r) => (r.finishedAt ? Date.parse(r.finishedAt) : Date.now()) - Date.parse(r.startedAt),
      requests: (r) => r.requests,
      summary: (r) => [r.scope, r.summary].filter(Boolean).join(' · ') || null,
    },
    'started',
    { ascendingFirst: ['job', 'status', 'summary'] },
  );

  const requests = useSort<ScrapeRequestDto, RequestSortKey>(
    computed(() => data.value?.requests ?? []),
    {
      at: (r) => Date.parse(r.at),
      web: (r) => r.provider,
      // Sin respuesta cuenta como el peor código.
      code: (r) => r.statusCode ?? 1000,
      ms: (r) => r.durationMs,
      origin: (r) => requestOrigin(r, runsById.value, jobTitles.value),
      url: (r) => `${r.method} ${r.url}`,
    },
    'at',
    { ascendingFirst: ['web', 'origin', 'url'] },
  );

  return { sources, runs, requests };
}
