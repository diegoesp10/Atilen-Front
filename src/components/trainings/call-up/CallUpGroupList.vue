<script setup lang="ts">
import type { CallUpEntryDto, MatchCallUpDto, Position } from '@/types/api';
import type { CallUpGroup } from './callUp';
import CallUpPlayerRow from './CallUpPlayerRow.vue';

// La lista de la plantilla por grupos (posiciones, «De baja» o todos sin título): cada grupo con cuántos van y, mientras
// se prepara, «Todos» o «Ninguno» para marcar el grupo entero.
defineProps<{
  callUp: MatchCallUpDto;
  groups: CallUpGroup[];
  /** Sin filtro: el grupo dice cuántos van de cuántos; filtrado, solo cuántos salen. */
  counting: boolean;
  editable: boolean;
  called: Set<string>;
  shownCalled: Set<string>;
  full: boolean;
  fullTitle: string;
  /** Por qué no se puede marcar el grupo entero (no caben); undefined si se puede. */
  groupBlocked: (entries: CallUpEntryDto[]) => string | undefined;
  photos: Record<string, string | null>;
  positionOf: Record<string, Position | null>;
  showPosition: boolean;
}>();
const emit = defineEmits<{ toggle: [squadPlayerId: string]; selectGroup: [entries: CallUpEntryDto[]] }>();
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-line">
    <div v-for="g in groups" :key="g.key">
      <div v-if="g.label" class="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-3 py-1.5">
        <span class="font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          {{ g.label }} ·
          <template v-if="counting"><span :class="g.called ? 'text-brand-500' : ''">{{ g.called }}</span>/{{ g.entries.length }}</template>
          <template v-else>{{ g.entries.length }}</template>
        </span>
        <button v-if="editable" type="button" class="tap-target text-2xs font-medium text-accent-400 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline" :disabled="!!groupBlocked(g.entries)" :title="groupBlocked(g.entries)" @click="emit('selectGroup', g.entries)">
          {{ g.entries.some((e) => !called.has(e.squadPlayerId)) ? 'Todos' : 'Ninguno' }}
        </button>
      </div>
      <ul class="divide-y divide-line border-b border-line last:border-b-0">
        <CallUpPlayerRow
          v-for="e in g.entries"
          :key="e.squadPlayerId"
          :entry="e"
          :call-up="callUp"
          :editable="editable"
          :checked="called.has(e.squadPlayerId)"
          :marked="shownCalled.has(e.squadPlayerId)"
          :full="full"
          :full-title="fullTitle"
          :photo-url="photos[e.squadPlayerId] ?? null"
          :position="positionOf[e.squadPlayerId] ?? null"
          :show-position="showPosition"
          @toggle="emit('toggle', e.squadPlayerId)"
        />
      </ul>
    </div>
  </div>
</template>
