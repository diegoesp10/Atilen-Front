<script setup lang="ts">
import PlayerName from '@/components/players/PlayerName.vue';
import InjuryDocuments from '@/components/squads/InjuryDocuments.vue';
import Badge from '@/components/ui/Badge.vue';
import type { InjuryDto, InjuryHistoryEntryDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { injuryWithLocation } from '@/utils/injuryAnatomy';
import { occasionIcon, occasionPlace } from '@/utils/injuryOccasion';
import { BUSY_TITLE, daysLabel, editableEntry, forecastNote, relapseBlocked, reopenBlocked } from './injuryPanel';

// Plantilla: el historial de esta temporada, plegado; cada lesión con sus días de baja, sus pruebas e informes y, para
// quien las gestiona, la recaída, deshacer el alta o borrarla.
const props = defineProps<{
  history: InjuryHistoryEntryDto[];
  /** Todas las lesiones del panel, para las recaídas y la lesión abierta. */
  entries: InjuryHistoryEntryDto[];
  squadId: string;
  photos: Record<string, string | null>;
  canManage: boolean;
  canOpenDocuments: boolean;
  busy: boolean;
}>();
const emit = defineEmits<{ relapse: [injury: InjuryDto]; reopen: [injury: InjuryDto]; remove: [injury: InjuryDto]; documents: [list: InjuryDto[]] }>();

const editable = (e: InjuryHistoryEntryDto) => editableEntry(e, props.canManage);
</script>

<template>
  <details class="mt-3 text-sm">
    <summary class="cursor-pointer text-slate-500">Historial ({{ history.length }})</summary>
    <ul class="mt-2 divide-y divide-slate-100">
      <li v-for="e in history" :key="e.injury.id" class="flex flex-wrap items-start justify-between gap-2 py-2 text-slate-600">
        <span class="min-w-0 flex-1">
          <PlayerName :name="e.injury.playerName" :photo-url="photos[e.injury.squadPlayerId] ?? null" class="font-medium text-slate-800" /> · {{ injuryWithLocation(e.injury) }}<template v-if="e.injury.reason"> · {{ e.injury.reason }}</template>
          <Badge v-if="e.injury.relapseOfInjuryId" tone="amber" class="ml-1" title="Ha vuelto a lesionarse de lo mismo después de un alta">Recaída</Badge>
          <span class="block text-xs text-slate-500">
            <template v-if="e.injury.returnedOn">{{ formatDate(e.injury.startedOn) }} → {{ formatDate(e.injury.returnedOn) }} · {{ daysLabel(e.injury.daysOut) }} de baja<template v-if="forecastNote(e.injury)"> · {{ forecastNote(e.injury) }}</template></template>
            <template v-else-if="e.injury.continuedOn">
              Desde el {{ formatDate(e.injury.startedOn) }} · pasó sin el alta a la temporada siguiente el {{ formatDate(e.injury.continuedOn) }} ({{ daysLabel(e.injury.daysOut) }} en esta): se lleva desde allí
            </template>
            <template v-else>Desde el {{ formatDate(e.injury.startedOn) }}, sin alta · {{ daysLabel(e.injury.daysOut) }}</template>
            <template v-if="e.injury.continuesInjuryId"> · viene de la temporada anterior</template>
            <template v-if="e.injury.playerLeft"> · causó baja en la plantilla: solo se consulta</template>
          </span>
          <span v-if="e.injury.occasion" class="block text-xs text-slate-500">
            <Icon :icon="occasionIcon(e.injury.occasion)" class="mr-1 h-2.5 w-2.5" />Se lesionó {{ occasionPlace(e.injury.occasion) }}
          </span>
          <InjuryDocuments :squad-id="squadId" :injury="e.injury" :can-manage="editable(e)" :can-open="canOpenDocuments" @updated="emit('documents', $event)" />
        </span>
        <span v-if="canManage" class="flex flex-wrap gap-1">
          <template v-if="editable(e) && e.injury.returnedOn">
            <button type="button" class="btn-ghost btn-sm px-2" :disabled="!!relapseBlocked(e.injury, entries, busy)" :title="relapseBlocked(e.injury, entries, busy) ?? 'Ha vuelto a lesionarse de lo mismo: lesión nueva enlazada a esta, que conserva su alta'" @click="emit('relapse', e.injury)">Recaída</button>
            <button type="button" class="btn-ghost btn-sm px-2" :disabled="!!reopenBlocked(e.injury, entries, busy)" :title="reopenBlocked(e.injury, entries, busy) ?? 'Solo si el alta se dio por error'" @click="emit('reopen', e.injury)">Deshacer el alta</button>
          </template>
          <button v-busy="busy" type="button" class="btn-ghost-danger btn-sm px-2" :disabled="busy" :title="busy ? BUSY_TITLE : 'Borrar la lesión (registrada por error)'" aria-label="Borrar" @click="emit('remove', e.injury)"><Icon icon="trash" class="h-3.5 w-3.5" /></button>
        </span>
      </li>
    </ul>
  </details>
</template>
