<script setup lang="ts">
import AgendaList from '@/components/trainings/AgendaList.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { SquadSummaryDto, TrainingSummaryDto } from '@/types/api';
import type { AgendaCalendarItem } from '@/types/clubAgenda';

/** «Lo próximo», al lado del calendario: los entrenamientos y partidos por orden, con lo último ya realizado delante. */
defineProps<{ items: AgendaCalendarItem[]; tagged: boolean; loading: boolean; chosen: SquadSummaryDto | null }>();
const emit = defineEmits<{ training: [session: TrainingSummaryDto] }>();
</script>

<template>
  <aside class="min-w-0">
    <h3 class="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Lo próximo</h3>
    <p class="mb-2 text-xs text-slate-500">
      {{ tagged ? 'Entrenamientos y partidos de todas tus plantillas' : 'Entrenamientos y partidos' }} por orden, con lo último ya realizado delante.
    </p>
    <LoadingState v-if="loading" label="Cargando lo próximo" shape="list" :count="3" />
    <EmptyState v-else-if="items.length === 0" icon="calendar-days" compact>Nada en las próximas semanas.</EmptyState>
    <AgendaList v-else :items="items" :squad-id="chosen?.id ?? ''" :team-id="chosen?.teamId ?? ''" can-manage @training="emit('training', $event)" />
  </aside>
</template>
