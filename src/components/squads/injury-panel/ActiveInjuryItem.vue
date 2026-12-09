<script setup lang="ts">
import PlayerName from '@/components/players/PlayerName.vue';
import InjuryCounter from '@/components/squads/InjuryCounter.vue';
import InjuryDocuments from '@/components/squads/InjuryDocuments.vue';
import Badge from '@/components/ui/Badge.vue';
import type { InjuryDto, InjuryHistoryEntryDto } from '@/types/api';
import { injuryFacts } from '@/utils/injuryAnatomy';
import { occasionIcon, occasionPlace } from '@/utils/injuryOccasion';
import { BUSY_TITLE } from './injuryPanel';

// Una lesión abierta: quién (en la plantilla), el tipo, dónde fue, por qué y dónde se lesionó, con su contador de días de
// baja y sus pruebas e informes; quien la gestiona le da el alta, la corrige o la borra.
defineProps<{
  entry: InjuryHistoryEntryDto;
  squadId: string;
  /** En el perfil no se repite el nombre del jugador. */
  playerId?: string | null;
  photoUrl: string | null;
  canManage: boolean;
  canOpenDocuments: boolean;
  busy: boolean;
}>();
const emit = defineEmits<{ close: []; edit: []; remove: []; documents: [list: InjuryDto[]] }>();
</script>

<template>
  <li class="py-3">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <p class="font-medium text-slate-800">
          <PlayerName v-if="!playerId" :name="entry.injury.playerName" :photo-url="photoUrl" />
          <Badge tone="red" :class="playerId ? '' : 'ml-2'">{{ entry.injury.typeLabel }}</Badge>
          <Badge v-if="entry.injury.relapseOfInjuryId" tone="amber" class="ml-1" title="Ha vuelto a lesionarse de lo mismo después del alta">Recaída</Badge>
        </p>
        <p v-if="entry.injury.location || injuryFacts(entry.injury)" class="mt-0.5 text-sm text-slate-700">
          <template v-if="entry.injury.location"><Icon icon="location-dot" class="mr-1 h-3 w-3 text-slate-400" />{{ entry.injury.location }}</template>
          <span v-if="injuryFacts(entry.injury)" class="text-xs text-slate-500"><template v-if="entry.injury.location"> · </template>{{ injuryFacts(entry.injury) }}</span>
        </p>
        <p v-if="entry.injury.reason" class="mt-0.5 text-sm text-slate-600">{{ entry.injury.reason }}</p>
        <p v-if="entry.injury.occasion" class="mt-0.5 text-xs text-slate-500">
          <Icon :icon="occasionIcon(entry.injury.occasion)" class="mr-1 h-3 w-3" />Se lesionó {{ occasionPlace(entry.injury.occasion) }}
        </p>
        <p v-if="entry.injury.continuesInjuryId" class="mt-0.5 text-xs text-slate-500">
          Viene de la temporada {{ entry.fromSeasonLabel ?? 'anterior' }}: es la misma lesión, que seguía abierta, y los días de baja se cuentan desde aquel parte.
        </p>
      </div>
      <div v-if="canManage" class="flex shrink-0 gap-1">
        <button type="button" class="btn-primary btn-sm" v-busy="busy" :disabled="busy" :title="busy ? BUSY_TITLE : 'Dar el alta: el día que se recupera cierra el contador'" @click="emit('close')"><Icon icon="check" class="mr-1 h-3 w-3" />Alta</button>
        <button type="button" class="btn-ghost btn-sm px-2" v-busy="busy" :disabled="busy" :title="busy ? BUSY_TITLE : 'Corregir la lesión'" aria-label="Corregir la lesión" @click="emit('edit')"><Icon icon="pen" class="h-3.5 w-3.5" /></button>
        <button type="button" class="btn-ghost-danger btn-sm px-2" v-busy="busy" :disabled="busy" :title="busy ? BUSY_TITLE : 'Borrar la lesión'" aria-label="Borrar la lesión" @click="emit('remove')"><Icon icon="trash" class="h-3.5 w-3.5" /></button>
      </div>
    </div>
    <InjuryCounter :injury="entry.injury" />
    <InjuryDocuments :squad-id="squadId" :injury="entry.injury" :can-manage="canManage" :can-open="canOpenDocuments" @updated="emit('documents', $event)" />
  </li>
</template>
