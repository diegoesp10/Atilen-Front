<script setup lang="ts">
import { toRef } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import FitBox from '@/components/ui/FitBox.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import { useSort } from '@/composables/useSort';
import type { AdminVideoDto } from '@/types/api';
import { formatBytes, formatKickoff, videoStatusLabels } from '@/utils/format';
import { failureCauseLabels } from '../videoAnalysis';
import {
  analysisLabels,
  analysisTone,
  sizeDetail,
  sortOptions,
  statusRank,
  statusTone,
  steps,
  t,
  videoDetail,
  type StatusFilter,
  type VideoSortKey,
} from './videosAdmin';

/**
 * La lista de vídeos: el club y el estado (en v-model de la página, que también filtra por causa) y la tabla, que en
 * estrecho se apila (FitBox) y se ordena con su selector. La insignia del Ojeador abre el análisis y «Ver», el vídeo.
 */
const props = defineProps<{
  total: number;
  rows: AdminVideoDto[];
  clubOptions: SelectOption[];
  statusOptions: ChoiceOption<StatusFilter>[];
  hasFilters: boolean;
  filteredBytes: number;
  opening: string | null;
}>();
const emit = defineEmits<{ clear: []; inspect: [video: AdminVideoDto]; play: [video: AdminVideoDto] }>();
const clubFilter = defineModel<string | null>('club', { required: true });
const statusFilter = defineModel<StatusFilter>('status', { required: true });

const { sorted, sortBy, state, sortKey, sortDesc } = useSort<AdminVideoDto, VideoSortKey>(
  toRef(props, 'rows'),
  {
    uploaded: (v) => Date.parse(v.uploadedAt),
    club: (v) => `${v.clubName ?? '~'} ${v.teamName}`,
    size: (v) => v.sizeBytes,
    status: (v) => statusRank[v.status],
    views: (v) => v.views,
  },
  'uploaded',
  { ascendingFirst: ['club'] },
);
</script>

<template>
  <section class="card space-y-4">
    <div class="grid grid-cols-1 items-end gap-3 sm:flex sm:flex-wrap">
      <div class="min-w-0 sm:min-w-64 sm:flex-1">
        <label class="label" for="admin-videos-club">Club</label>
        <SearchSelect id="admin-videos-club" placeholder="Todos los clubes" :model-value="clubFilter" :options="clubOptions" clearable @update:model-value="clubFilter = ($event as string | null)" />
      </div>
      <button v-if="hasFilters" type="button" class="btn-ghost btn-sm justify-self-start" @click="emit('clear')">Quitar filtros</button>
    </div>
    <ChoiceToggle v-model="statusFilter" :options="statusOptions" label="Qué vídeos enseñar" size="xs" min-item="8rem" />

    <p v-if="total === 0" class="text-sm text-slate-500">Todavía no hay ningún vídeo subido.</p>
    <p v-else-if="rows.length === 0" class="text-sm text-slate-500">Ninguno con este filtro.</p>
    <template v-else>
      <p v-if="hasFilters" class="text-xs text-slate-500">{{ rows.length }} de {{ total }} · {{ formatBytes(filteredBytes) }}</p>
      <FitBox :steps="steps" :class="t.box">
        <SortPicker
          :class="t.picker"
          :options="sortOptions"
          :sort-key="sortKey"
          :sort-desc="sortDesc"
          :kinds="{ uploaded: 'date', club: 'text' }"
          label="Columna por la que se ordenan los vídeos"
          @sort="sortBy"
        />
        <table :class="t.table">
          <thead :class="t.head">
            <tr>
              <SortHeader :class="t.th" label="Vídeo" title="Fecha de subida" v-bind="state('uploaded')" @sort="sortBy('uploaded')" />
              <SortHeader :class="t.th" label="Club" title="Club y equipo" v-bind="state('club')" @sort="sortBy('club')" />
              <SortHeader :class="t.th" class="text-right" label="Ocupa" v-bind="state('size')" @sort="sortBy('size')" />
              <SortHeader :class="t.th" label="Estado" title="Compresión y análisis" v-bind="state('status')" @sort="sortBy('status')" />
              <SortHeader :class="t.th" class="text-right" label="Vistas" title="Personas distintas que lo han visto" v-bind="state('views')" @sort="sortBy('views')" />
              <th :class="t.th">Archivo</th>
              <th :class="t.th"><span class="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody :class="t.body">
            <tr v-for="v in sorted" :key="v.id" :class="t.row">
              <td :class="[t.td, t.title]">
                <p class="break-words font-medium text-slate-900">{{ v.title }}</p>
                <p class="text-xs text-slate-500">{{ videoDetail(v) }}</p>
                <p class="text-xs text-slate-500">Subido el {{ formatKickoff(v.uploadedAt) }} por {{ v.uploadedBy }}</p>
              </td>
              <td :class="t.td">
                <span :class="t.label">Club: </span>
                <span class="text-slate-900">{{ v.clubName ?? 'Sin club' }}</span>
                <p class="text-xs text-slate-500 group-data-[stacked]/videos:ml-1.5 group-data-[stacked]/videos:inline">{{ v.teamName }}</p>
              </td>
              <td :class="t.td" class="text-right group-data-[stacked]/videos:text-left">
                <span :class="t.label">Ocupa: </span>
                <span class="whitespace-nowrap font-semibold tabular-nums text-slate-900">{{ formatBytes(v.sizeBytes) }}</span>
                <p v-if="sizeDetail(v)" class="whitespace-nowrap text-xs text-slate-500 group-data-[stacked]/videos:ml-1.5 group-data-[stacked]/videos:inline">{{ sizeDetail(v) }}</p>
              </td>
              <td :class="t.td">
                <div class="flex flex-wrap gap-1">
                  <Badge :tone="statusTone[v.status]">{{ videoStatusLabels[v.status] }}<template v-if="v.status === 'Processing'"> · {{ v.progress }} %</template></Badge>
                  <button
                    v-if="v.analysis && analysisLabels[v.analysis]"
                    type="button"
                    class="tap-target rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                    :title="`Ver el análisis de ${v.title}`"
                    @click="emit('inspect', v)"
                  >
                    <Badge :tone="analysisTone[v.analysis] ?? 'slate'">
                      Ojeador: {{ analysisLabels[v.analysis] }}<template v-if="v.analysisFailure"> · {{ failureCauseLabels[v.analysisFailure] }}</template>
                    </Badge>
                  </button>
                </div>
                <p v-if="v.processingError" class="mt-0.5 break-words text-xs text-danger">{{ v.processingError }}</p>
              </td>
              <td :class="t.td" class="text-right tabular-nums text-slate-700 group-data-[stacked]/videos:text-left">
                <span :class="t.label">Vistas: </span>{{ v.views }}
              </td>
              <td :class="[t.td, t.key]">
                <span :class="t.label">Archivo: </span>
                <code class="break-all font-figures text-2xs text-slate-600">{{ v.storageKey }}</code>
              </td>
              <td :class="t.td" class="whitespace-nowrap text-right group-data-[stacked]/videos:pt-2 group-data-[stacked]/videos:text-left">
                <button v-busy="opening === v.id" type="button" class="btn-secondary btn-sm" :title="`Ver ${v.title}`" :disabled="opening !== null" @click="emit('play', v)">
                  <Icon icon="play" class="mr-1.5 h-3 w-3" />Ver
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </FitBox>
    </template>
  </section>
</template>
