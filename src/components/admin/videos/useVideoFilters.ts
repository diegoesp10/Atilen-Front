import { computed, ref, type Ref } from 'vue';
import type { AdminVideoDto } from '@/types/api';
import { causeOptionsOf, clubOptionsOf, failuresByAnalyzerOf, inStatus, NO_CLUB, statusOptionsOf, type CauseFilter, type StatusFilter } from './videosAdmin';

/**
 * Los filtros de «Vídeos»: el club, el estado y la causa del fallo del Ojeador. Los fallos se cuentan sobre el club
 * elegido; la lista, con los tres.
 */
export function useVideoFilters(videos: Ref<AdminVideoDto[]>) {
  const clubFilter = ref<string | null>(null);
  const statusFilter = ref<StatusFilter>('all');
  const causeFilter = ref<CauseFilter>('all');

  const clubOptions = computed(() => clubOptionsOf(videos.value));
  const byClub = computed(() =>
    clubFilter.value === null ? videos.value : videos.value.filter((v) => (clubFilter.value === NO_CLUB ? !v.clubName : v.clubName === clubFilter.value)),
  );
  const statusOptions = computed(() => statusOptionsOf(byClub.value));
  const analysisFailures = computed(() => byClub.value.filter((v) => v.analysisFailure !== null));
  const causeOptions = computed(() => causeOptionsOf(analysisFailures.value));
  const failuresByAnalyzer = computed(() => failuresByAnalyzerOf(analysisFailures.value));

  const rows = computed(() =>
    byClub.value.filter((v) => inStatus(v.status, statusFilter.value) && (causeFilter.value === 'all' || v.analysisFailure === causeFilter.value)),
  );
  const filteredBytes = computed(() => rows.value.reduce((sum, v) => sum + v.sizeBytes, 0));
  const hasFilters = computed(() => clubFilter.value !== null || statusFilter.value !== 'all' || causeFilter.value !== 'all');
  function clearFilters() {
    clubFilter.value = null;
    statusFilter.value = 'all';
    causeFilter.value = 'all';
  }

  return {
    clubFilter,
    statusFilter,
    causeFilter,
    clubOptions,
    statusOptions,
    analysisFailures,
    causeOptions,
    failuresByAnalyzer,
    rows,
    filteredBytes,
    hasFilters,
    clearFilters,
  };
}
