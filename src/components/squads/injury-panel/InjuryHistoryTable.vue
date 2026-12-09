<script setup lang="ts">
import InjuryDocuments from '@/components/squads/InjuryDocuments.vue';
import Badge from '@/components/ui/Badge.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import type { InjuryDto, InjuryHistoryEntryDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { injuryFacts } from '@/utils/injuryAnatomy';
import { occasionIcon, occasionPlace } from '@/utils/injuryOccasion';
import { BUSY_TITLE, daysLabel, deletableEntry, editableEntry, forecastDiff, forecastNote, relapseBlocked, relapseOf, reopenBlocked } from './injuryPanel';
import type { HistoryKey } from './useHistoryTable';

// Perfil: las lesiones superadas en una tabla ordenable, con lo previsto frente a lo real; cada fila se abre con el
// detalle, sus pruebas e informes y, si es de esta plantilla, la recaída, deshacer el alta o borrarla.
const props = defineProps<{
  /** Las superadas, ya ordenadas. */
  rows: InjuryHistoryEntryDto[];
  /** Todas las lesiones del panel, para las recaídas y la lesión abierta. */
  entries: InjuryHistoryEntryDto[];
  /** El equipo debajo de la temporada: solo si ha estado en más de uno. */
  showTeam: boolean;
  state: (key: HistoryKey) => { active: boolean; desc: boolean };
  openRow: string | null;
  canManage: boolean;
  canOpenDocuments: boolean;
  busy: boolean;
}>();
const emit = defineEmits<{
  sort: [key: HistoryKey];
  toggle: [injuryId: string];
  relapse: [injury: InjuryDto];
  reopen: [injury: InjuryDto];
  remove: [injury: InjuryDto];
  documents: [list: InjuryDto[]];
}>();

const editable = (e: InjuryHistoryEntryDto) => editableEntry(e, props.canManage);
const deletable = (e: InjuryHistoryEntryDto) => deletableEntry(e, props.canManage);
const relapseOfInjury = (injury: InjuryDto) => relapseOf(props.entries, injury);
</script>

<template>
  <div class="mt-4">
    <h3 class="mb-2 text-sm font-semibold text-slate-900">Lesiones superadas <span class="font-normal text-slate-400">· {{ rows.length }}</span></h3>
    <div class="overflow-x-auto rounded-lg border border-line">
      <table class="table-sticky min-w-full text-sm">
        <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="px-3 py-2 text-left" label="Lesión" v-bind="state('type')" @sort="emit('sort', 'type')" />
            <SortHeader class="col-md px-3 py-2 text-left" label="Temporada" v-bind="state('season')" @sort="emit('sort', 'season')" />
            <SortHeader class="px-3 py-2 text-left" label="Parte" title="Día del parte de lesión" v-bind="state('start')" @sort="emit('sort', 'start')" />
            <SortHeader class="px-3 py-2 text-left" label="Alta" title="Día del alta" v-bind="state('end')" @sort="emit('sort', 'end')" />
            <SortHeader class="px-3 py-2 text-right" label="Días" title="Días de baja reales, del parte al alta" v-bind="state('days')" @sort="emit('sort', 'days')" />
            <SortHeader class="col-sm px-3 py-2 text-right" label="Previstos" title="Días de baja previstos al dar el parte" v-bind="state('forecast')" @sort="emit('sort', 'forecast')" />
            <th class="px-2 py-2"><span class="sr-only">Detalle</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <template v-for="e in rows" :key="e.injury.id">
            <tr class="cursor-pointer hover:bg-surface-2" @click="emit('toggle', e.injury.id)">
              <td class="px-3 py-2">
                <span class="font-medium text-slate-800">{{ e.injury.typeLabel }}</span>
                <Badge v-if="e.injury.relapseOfInjuryId" tone="amber" class="ml-1" title="Ha vuelto a lesionarse de lo mismo después de un alta">Recaída</Badge>
                <span v-if="e.injury.location" class="block text-xs text-slate-500">{{ e.injury.location }}</span>
              </td>
              <td class="col-md px-3 py-2 text-slate-600">
                <template v-if="e.fromSeasonLabel">{{ e.fromSeasonLabel }} → </template>{{ e.seasonLabel }}<span v-if="showTeam" class="block text-xs text-slate-500">{{ e.teamName }}</span>
              </td>
              <td class="whitespace-nowrap px-3 py-2 tabular-nums text-slate-600">{{ formatDate(e.injury.startedOn) }}</td>
              <td class="whitespace-nowrap px-3 py-2 tabular-nums text-slate-600">
                <template v-if="e.injury.returnedOn">{{ formatDate(e.injury.returnedOn) }}</template>
                <span v-else-if="e.injury.continuedOn" class="text-warning" :title="`Pasó sin el alta a la temporada siguiente el ${formatDate(e.injury.continuedOn)}`">Pasó sin alta</span>
                <span v-else class="text-warning">Sin alta</span>
              </td>
              <td class="px-3 py-2 text-right font-semibold tabular-nums text-slate-900">{{ e.injury.daysOut }}</td>
              <td class="col-sm whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-600">
                <template v-if="e.injury.initialExpectedDays != null">
                  {{ e.injury.initialExpectedDays }}
                  <span v-if="forecastDiff(e.injury)" class="ml-1 text-xs" :class="forecastDiff(e.injury)! > 0 ? 'text-warning' : 'text-success'">
                    {{ forecastDiff(e.injury)! > 0 ? '+' : '−' }}{{ Math.abs(forecastDiff(e.injury)!) }}
                  </span>
                </template>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="px-2 py-2 text-right">
                <button type="button" class="btn-ghost px-1.5 py-1" :aria-expanded="openRow === e.injury.id" :aria-label="openRow === e.injury.id ? 'Ocultar el detalle' : 'Ver el detalle'" @click.stop="emit('toggle', e.injury.id)">
                  <Icon :icon="openRow === e.injury.id ? 'chevron-up' : 'chevron-down'" class="h-3 w-3" />
                </button>
              </td>
            </tr>
            <tr v-if="openRow === e.injury.id">
              <td colspan="7" class="bg-surface-2 px-3 py-3 text-sm">
                <p v-if="injuryFacts(e.injury)" class="text-xs text-slate-600">{{ injuryFacts(e.injury) }}</p>
                <p v-if="e.injury.reason" class="text-slate-700">{{ e.injury.reason }}</p>
                <p v-if="e.injury.occasion" class="mt-0.5 text-xs text-slate-600">
                  <Icon :icon="occasionIcon(e.injury.occasion)" class="mr-1 h-3 w-3" />Se lesionó {{ occasionPlace(e.injury.occasion) }}.
                </p>
                <p class="mt-0.5 text-xs text-slate-600">
                  <template v-if="e.injury.returnedOn">
                    Del parte ({{ formatDate(e.injury.startedOn) }}) al alta ({{ formatDate(e.injury.returnedOn) }}): {{ daysLabel(e.injury.daysOut) }} de baja<template v-if="forecastNote(e.injury)">; {{ forecastNote(e.injury) }}</template>.
                  </template>
                  <template v-else-if="e.injury.continuedOn">
                    Pasó sin el alta a la temporada siguiente el {{ formatDate(e.injury.continuedOn) }}: {{ daysLabel(e.injury.daysOut) }} de baja desde el parte ({{ formatDate(e.injury.startedOn) }}) hasta entonces.
                  </template>
                  <template v-else>Sin alta registrada: {{ daysLabel(e.injury.daysOut) }} desde el parte ({{ formatDate(e.injury.startedOn) }}).</template>
                </p>
                <p v-if="e.fromSeasonLabel" class="mt-0.5 text-xs text-slate-500">
                  El parte es de la temporada {{ e.fromSeasonLabel }}: pasó abierta a la siguiente y es la misma lesión, así que sale una sola vez (con las pruebas e informes de las dos).
                </p>
                <p v-if="relapseOfInjury(e.injury)" class="mt-0.5 text-xs text-slate-500">
                  Recaída de la lesión del {{ formatDate(relapseOfInjury(e.injury)!.startedOn) }}<template v-if="relapseOfInjury(e.injury)!.returnedOn">, con el alta el {{ formatDate(relapseOfInjury(e.injury)!.returnedOn!) }}</template>.
                </p>
                <p v-if="e.otherSquad" class="mt-0.5 text-xs text-slate-500">Es de la plantilla de {{ e.teamName }} en la temporada {{ e.seasonLabel }}: aquí se consulta; se corrige desde aquella.</p>
                <p v-else-if="e.injury.playerLeft" class="mt-0.5 text-xs text-slate-500">Causó baja en la plantilla: solo se consulta.</p>
                <InjuryDocuments :squad-id="e.squadId" :injury="e.injury" :can-manage="editable(e)" :can-open="canOpenDocuments" @updated="emit('documents', $event)" />
                <div v-if="editable(e) || deletable(e)" class="mt-2 flex flex-wrap gap-1">
                  <template v-if="editable(e) && e.injury.returnedOn">
                    <button type="button" class="btn-secondary btn-sm px-2.5" :disabled="!!relapseBlocked(e.injury, entries, busy)" :title="relapseBlocked(e.injury, entries, busy) ?? 'Ha vuelto a lesionarse de lo mismo: lesión nueva enlazada a esta, que conserva su alta'" @click="emit('relapse', e.injury)">Recaída</button>
                    <button type="button" class="btn-ghost btn-sm px-2.5" :disabled="!!reopenBlocked(e.injury, entries, busy)" :title="reopenBlocked(e.injury, entries, busy) ?? 'Solo si el alta se dio por error'" @click="emit('reopen', e.injury)">Deshacer el alta</button>
                  </template>
                  <button v-if="deletable(e)" type="button" class="btn-ghost-danger btn-sm px-2" :disabled="busy" :title="busy ? BUSY_TITLE : 'Borrar la lesión (registrada por error)'" aria-label="Borrar la lesión" @click="emit('remove', e.injury)"><Icon icon="trash" class="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <p class="mt-1.5 text-2xs text-slate-500">Días de baja contados del día del parte al del alta. «Previstos» es lo que se previó al dar el parte: así se ve lo que tardó de verdad frente a lo esperado.</p>
  </div>
</template>
