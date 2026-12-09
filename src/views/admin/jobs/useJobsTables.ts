import { computed, type Ref } from 'vue';
import { useSort } from '@/composables/useSort';
import { runStatusLabels as statusLabels } from '@/components/admin/jobs';
import type { JobRunDto, JobsOverviewDto, ScrapeRequestDto, ScrapeSourceDto } from '@/types/api';
import { requestOrigin, sourceTitle, time } from './jobsView';

/** Lo que una cabecera ordenable necesita saber de su columna (para `v-bind` en `SortHeader`). */
export type SortState<K extends string> = (key: K) => { active: boolean; desc: boolean };

export type SourceSortKey = 'web' | 'hour' | 'day' | 'state' | 'last24h' | 'last';
export type RunSortKey = 'started' | 'job' | 'status' | 'duration' | 'requests' | 'summary';
export type RequestSortKey = 'at' | 'web' | 'code' | 'ms' | 'origin' | 'url';

/**
 * El orden de las tres tablas de «Trabajos y scrapeos» (webs externas, ejecuciones y últimas llamadas). Vive en la
 * página y no en cada tabla para que se conserve al ir a otro apartado y volver.
 */
export function useJobsTables(data: Ref<JobsOverviewDto | null>, jobTitles: Ref<Map<string, string>>, runsById: Ref<Map<string, JobRunDto>>) {
  const sources = computed(() => data.value?.sources ?? []);
  const { sorted: sortedSources, sortBy: sortSources, state: sourceSortState } = useSort<ScrapeSourceDto, SourceSortKey>(
    sources,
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

  const runs = computed(() => data.value?.runs ?? []);
  const { sorted: sortedRuns, sortBy: sortRuns, state: runSortState } = useSort<JobRunDto, RunSortKey>(
    runs,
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

  const requests = computed(() => data.value?.requests ?? []);
  const { sorted: sortedRequests, sortBy: sortRequests, state: requestSortState } = useSort<ScrapeRequestDto, RequestSortKey>(
    requests,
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

  return {
    sortedSources,
    sortSources,
    sourceSortState,
    sortedRuns,
    sortRuns,
    runSortState,
    sortedRequests,
    sortRequests,
    requestSortState,
  };
}
