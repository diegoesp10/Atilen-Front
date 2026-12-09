<script setup lang="ts">
import { toRef } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import FitBox from '@/components/ui/FitBox.vue';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import { storageTable as st, storageTableSteps } from '@/components/licensing/storageTable';
import { useSort } from '@/composables/useSort';
import type { ClubStorageVideoDto, VideoStatus } from '@/types/api';
import { formatDate, formatStorage, videoPartLabels, videoStatusLabels, type Tone } from '@/utils/format';

/** Los vídeos de partido que ocupan el espacio de los equipos del club, del que más ocupa al que menos; «Ver» abre el partido. */
const props = defineProps<{ videos: ClubStorageVideoDto[] }>();

type VideoKey = 'match' | 'team' | 'size' | 'uploaded';
const table = useSort<ClubStorageVideoDto, VideoKey>(
  toRef(props, 'videos'),
  {
    match: (v) => (v.kickoffAt ? Date.parse(v.kickoffAt) : null),
    team: (v) => v.teamName,
    size: (v) => v.sizeBytes,
    uploaded: (v) => Date.parse(v.uploadedAt),
  },
  'size',
  { ascendingFirst: ['team'] },
);
const sortOptions: SelectOption[] = [
  { value: 'size', label: 'Lo que ocupa' },
  { value: 'match', label: 'Fecha del partido' },
  { value: 'uploaded', label: 'Fecha de subida' },
  { value: 'team', label: 'Equipo' },
];

const statusTone: Record<VideoStatus, Tone> = { Ready: 'green', Processing: 'blue', Uploaded: 'slate', Failed: 'amber' };
const sheetLink = (v: ClubStorageVideoDto) => ({ name: 'sheet', params: { squadId: v.squadId, matchId: v.matchId }, query: { tab: 'video' } });
</script>

<template>
  <FitBox :steps="storageTableSteps" :class="st.box">
    <SortPicker
      :class="st.picker"
      :options="sortOptions"
      :sort-key="table.sortKey.value"
      :sort-desc="table.sortDesc.value"
      :kinds="{ match: 'date', uploaded: 'date', team: 'text' }"
      label="Columna por la que se ordenan los vídeos"
      @sort="table.sortBy"
    />
    <table :class="st.table">
      <thead :class="st.head">
        <tr>
          <SortHeader :class="st.th" label="Partido" title="Fecha del partido" v-bind="table.state('match')" @sort="table.sortBy('match')" />
          <SortHeader :class="st.th" label="Equipo" v-bind="table.state('team')" @sort="table.sortBy('team')" />
          <SortHeader :class="[st.th, 'text-right']" label="Ocupa" v-bind="table.state('size')" @sort="table.sortBy('size')" />
          <SortHeader :class="st.th" label="Subido" title="Fecha de subida" v-bind="table.state('uploaded')" @sort="table.sortBy('uploaded')" />
          <th :class="st.th"><span class="sr-only">Acciones</span></th>
        </tr>
      </thead>
      <tbody :class="st.body">
        <tr v-for="v in table.sorted.value" :key="v.videoId" :class="st.row">
          <td :class="[st.td, st.title]">
            <p class="break-words font-medium text-slate-900">{{ v.title }}</p>
            <p class="text-xs text-slate-500">
              {{ videoPartLabels[v.part] }}<template v-if="v.kickoffAt"> · {{ formatDate(v.kickoffAt) }}</template>
            </p>
          </td>
          <td :class="st.td" class="text-slate-700"><span :class="st.label">Equipo: </span>{{ v.teamName }}</td>
          <td :class="[st.td, st.num]">
            <span :class="st.label">Ocupa: </span>
            <span class="whitespace-nowrap font-semibold tabular-nums text-slate-900">{{ formatStorage(v.sizeBytes) }}</span>
            <p v-if="v.originalSizeBytes" class="whitespace-nowrap text-xs text-slate-500" :class="st.inlineNote">antes {{ formatStorage(v.originalSizeBytes) }}</p>
            <Badge v-if="v.status !== 'Ready'" :tone="statusTone[v.status]" class="mt-1" :class="st.inlineNote">{{ videoStatusLabels[v.status] }}</Badge>
          </td>
          <td :class="st.td" class="text-xs text-slate-500">
            <span :class="st.label">Subido: </span>{{ formatDate(v.uploadedAt) }} · {{ v.uploadedBy }}
          </td>
          <td :class="[st.td, st.action]">
            <RouterLink :to="sheetLink(v)" class="btn-secondary btn-sm" :title="`Abrir el vídeo de ${v.title}`">
              <Icon icon="play" class="mr-1.5 h-3 w-3" />Ver
            </RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </FitBox>
</template>
