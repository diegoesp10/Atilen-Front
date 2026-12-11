<script setup lang="ts">
import PlayerName from '@/components/players/PlayerName.vue';
import DisciplineBadge from '@/components/squads/DisciplineBadge.vue';
import InjuryNote from '@/components/trainings/InjuryNote.vue';
import SuspensionNote from '@/components/trainings/SuspensionNote.vue';
import Badge from '@/components/ui/Badge.vue';
import type { CallUpEntryDto, MatchCallUpDto, Position } from '@/types/api';
import { warnedDiscipline } from '@/utils/discipline';
import { callUpResponseLabels, callUpResponseTone, positionLabels } from '@/utils/format';
import { blocked, blockedTitle, delivery, deliveryTitle } from './callUp';

// Un jugador en la lista de la convocatoria: la casilla para convocarlo mientras se prepara (o el check de convocado con
// la lista fija), por qué no puede ir, si está apercibido y, enviada, su respuesta y si le ha llegado o la ha abierto.
defineProps<{
  entry: CallUpEntryDto;
  callUp: MatchCallUpDto;
  editable: boolean;
  /** Marcado en el borrador. */
  checked: boolean;
  /** Sale como convocado: el borrador mientras se prepara; con la lista fija, lo enviado. */
  marked: boolean;
  full: boolean;
  fullTitle: string;
  photoUrl: string | null;
  position: Position | null;
  /** Sin agrupar por posición, la posición va en la fila. */
  showPosition: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
  <li class="flex flex-wrap items-center gap-2 px-3 py-2 text-sm" :class="marked ? (callUp.closed ? 'bg-surface-2/60' : 'bg-brand-500/5') : ''">
    <label v-if="editable" class="flex shrink-0 cursor-pointer items-center justify-center pointer-coarse:min-w-tap">
      <input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40" :checked="checked" :disabled="blocked(entry) || (full && !checked)" :aria-label="`Convocar a ${entry.playerName}`" :title="blockedTitle(entry) ?? (full && !checked ? fullTitle : undefined)" @change="emit('toggle')" />
    </label>
    <Icon v-else-if="entry.called" icon="check" class="h-4 w-4 shrink-0" :class="callUp.closed ? 'text-slate-400' : 'text-brand-500'" aria-label="Convocado" />
    <span v-else class="w-4 shrink-0" />
    <span class="flex min-w-0 flex-1 basis-40 items-center gap-1.5" :class="blocked(entry) ? 'opacity-60' : ''">
      <PlayerName :name="entry.playerName" :photo-url="photoUrl" class="min-w-0" />
      <Badge v-if="callUp.mine && entry.squadPlayerId === callUp.mine.squadPlayerId" tone="blue" class="shrink-0">Tú</Badge>
    </span>
    <SuspensionNote v-if="entry.suspended" :suspension="entry.suspension" class="basis-full pl-6 sm:basis-auto sm:pl-0" />
    <InjuryNote v-if="entry.injured" :injury="entry.injury" class="basis-full pl-6 sm:basis-auto sm:pl-0" />
    <DisciplineBadge v-if="!callUp.closed" :discipline="warnedDiscipline(entry)" class="shrink-0" />
    <span v-if="showPosition" class="hidden text-xs text-slate-500 sm:inline">{{ position ? positionLabels[position] : '' }}</span>
    <template v-if="callUp.status === 'Published'">
      <Badge v-if="entry.called" :tone="callUpResponseTone[entry.response]">{{ callUpResponseLabels[entry.response] }}</Badge>
      <Badge v-else-if="entry.response === 'Acknowledged'" tone="slate">Enterado</Badge>
      <Badge v-else-if="entry.linked" tone="slate">No va</Badge>
      <span v-if="(callUp.canEdit || callUp.canSupervise) && entry.linked" class="inline-flex w-14 shrink-0 items-center justify-end gap-1 text-xs" :title="deliveryTitle(entry)">
        <template v-if="delivery(entry) === 'seen'"><Icon icon="check-double" class="h-3.5 w-3.5 text-success" aria-label="Vista" /><span class="text-success">Vista</span></template>
        <template v-else-if="delivery(entry) === 'sent'"><Icon icon="check" class="h-3.5 w-3.5 text-slate-400" aria-label="Enviada" /><span class="text-slate-400">Enviada</span></template>
      </span>
    </template>
    <span v-if="!entry.linked" class="text-xs text-slate-400" title="Sin cuenta en la app: no le llega el aviso">sin cuenta</span>
  </li>
</template>
