<script setup lang="ts">
import { toRef } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import FitBox from '@/components/ui/FitBox.vue';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import { clipHolders, clipStretch, clipTitle } from '@/components/licensing/storageClips';
import { storageTable as st, storageTableSteps } from '@/components/licensing/storageTable';
import { useSort } from '@/composables/useSort';
import type { ClubStorageClipDto } from '@/types/api';
import { formatDate, formatStorage } from '@/utils/format';

/**
 * Los recortes de jugadas que ocupan el espacio de los equipos del club: cada uno es un vídeo corto aparte del partido, que
 * cuenta una vez aunque lo tengan varias cuentas. «Ver» lo abre sin cargar el partido.
 */
const props = defineProps<{ clips: ClubStorageClipDto[] }>();
const emit = defineEmits<{ play: [clip: ClubStorageClipDto] }>();

type ClipKey = 'match' | 'team' | 'size' | 'saved';
const table = useSort<ClubStorageClipDto, ClipKey>(
  toRef(props, 'clips'),
  {
    match: (c) => (c.kickoffAt ? Date.parse(c.kickoffAt) : null),
    team: (c) => c.teamName,
    size: (c) => c.sizeBytes,
    saved: (c) => Date.parse(c.createdAt),
  },
  'size',
  { ascendingFirst: ['team'] },
);
const sortOptions: SelectOption[] = [
  { value: 'size', label: 'Lo que ocupa' },
  { value: 'match', label: 'Fecha del partido' },
  { value: 'saved', label: 'Fecha en que se guardó' },
  { value: 'team', label: 'Equipo' },
];
</script>

<template>
  <FitBox :steps="storageTableSteps" :class="st.box">
    <SortPicker
      :class="st.picker"
      :options="sortOptions"
      :sort-key="table.sortKey.value"
      :sort-desc="table.sortDesc.value"
      :kinds="{ match: 'date', saved: 'date', team: 'text' }"
      label="Columna por la que se ordenan las jugadas"
      @sort="table.sortBy"
    />
    <table :class="st.table">
      <thead :class="st.head">
        <tr>
          <SortHeader :class="st.th" label="Jugada" title="Fecha del partido" v-bind="table.state('match')" @sort="table.sortBy('match')" />
          <SortHeader :class="st.th" label="Equipo" v-bind="table.state('team')" @sort="table.sortBy('team')" />
          <SortHeader :class="[st.th, 'text-right']" label="Ocupa" v-bind="table.state('size')" @sort="table.sortBy('size')" />
          <SortHeader :class="st.th" label="La tienen" title="Fecha en que se guardó" v-bind="table.state('saved')" @sort="table.sortBy('saved')" />
          <th :class="st.th"><span class="sr-only">Acciones</span></th>
        </tr>
      </thead>
      <tbody :class="st.body">
        <tr v-for="c in table.sorted.value" :key="c.clipId" :class="st.row">
          <td :class="[st.td, st.title]">
            <p class="break-words font-medium text-slate-900">{{ clipTitle(c) }}</p>
            <p class="break-words text-xs text-slate-500">
              {{ c.matchTitle }}<template v-if="c.kickoffAt"> · {{ formatDate(c.kickoffAt) }}</template>
            </p>
            <p class="text-xs tabular-nums text-slate-500">{{ clipStretch(c) }}</p>
          </td>
          <td :class="st.td" class="text-slate-700"><span :class="st.label">Equipo: </span>{{ c.teamName }}</td>
          <td :class="[st.td, st.num]">
            <span :class="st.label">Ocupa: </span>
            <span class="whitespace-nowrap font-semibold tabular-nums text-slate-900">{{ formatStorage(c.sizeBytes) }}</span>
            <Badge v-if="c.videoDeleted" tone="slate" class="mt-1" :class="st.inlineNote" title="El vídeo del partido ya se borró: la jugada sigue y sigue ocupando">
              Sin el partido
            </Badge>
          </td>
          <td :class="st.td" class="text-xs text-slate-500">
            <span :class="st.label">La tienen: </span>{{ clipHolders(c) }}
            <span class="block" :class="st.inlineNote">Guardada el {{ formatDate(c.createdAt) }}</span>
          </td>
          <td :class="[st.td, st.action]">
            <button type="button" class="btn-secondary btn-sm" :aria-label="`Ver ${clipTitle(c)}`" :title="`Ver ${clipTitle(c)}`" @click="emit('play', c)">
              <Icon icon="play" class="mr-1.5 h-3 w-3" />Ver
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </FitBox>
</template>
