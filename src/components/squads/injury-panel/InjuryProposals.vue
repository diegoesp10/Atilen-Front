<script setup lang="ts">
import PlayerName from '@/components/players/PlayerName.vue';
import type { InjuryHistoryEntryDto, InjuryProposalDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { injuryWithLocation } from '@/utils/injuryAnatomy';
import { BUSY_TITLE, openInjuryOf } from './injuryPanel';

// Posibles lesiones: lo que cuentan las crónicas de los partidos. Quien registra las lesiones la registra con un clic
// (lo revisa antes de guardar), la enlaza con la lesión que ya tiene abierta o la descarta.
const props = defineProps<{
  proposals: InjuryProposalDto[];
  /** Todas las lesiones del panel, para saber quién tiene ya una abierta. */
  entries: InjuryHistoryEntryDto[];
  playerId?: string | null;
  canManage: boolean;
  busy: boolean;
  photos: Record<string, string | null>;
}>();
const emit = defineEmits<{ register: [proposal: InjuryProposalDto]; link: [proposal: InjuryProposalDto]; dismiss: [proposal: InjuryProposalDto] }>();

const openOf = (squadPlayerId: string) => openInjuryOf(props.entries, squadPlayerId);
</script>

<template>
  <div class="mb-3 rounded-lg border border-warning-line bg-warning-soft p-3 text-sm text-warning-strong" role="status">
    <p class="font-semibold">
      <Icon icon="newspaper" class="mr-1.5 h-3.5 w-3.5" />{{ proposals.length === 1 ? 'Posible lesión' : 'Posibles lesiones' }}
      <span class="font-normal">· {{ proposals.length }}</span>
    </p>
    <p class="mt-0.5 text-xs text-warning">
      Lo que cuentan las crónicas de los partidos.
      <template v-if="canManage">No es una lesión hasta que la registras; si no fue así, descártala.</template>
      <template v-else>No es una lesión hasta que el cuerpo técnico la registra.</template>
    </p>
    <ul class="mt-1 divide-y divide-warning-line">
      <li v-for="p in proposals" :key="p.id" class="flex flex-wrap items-start justify-between gap-2 py-2">
        <div class="min-w-0 flex-1">
          <p v-if="!playerId" class="font-medium text-slate-800"><PlayerName :name="p.playerName" :photo-url="photos[p.squadPlayerId] ?? null" /></p>
          <p class="text-xs text-warning">
            J{{ p.matchday }} · {{ p.homeTeam }} – {{ p.awayTeam }} · {{ formatDate(p.matchDate) }}<template v-if="p.minute !== null"> · dejó el campo en el {{ p.minute }}'</template>
          </p>
          <blockquote class="mt-1 border-l-2 border-warning-line pl-2 text-xs italic">«{{ p.excerpt }}»</blockquote>
          <a :href="p.sourceUrl" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-xs font-medium text-warning-strong underline underline-offset-2">
            Leer la crónica<Icon icon="up-right-from-square" class="ml-1 h-2.5 w-2.5" />
          </a>
          <p v-if="canManage && openOf(p.squadPlayerId)" class="mt-1 text-xs text-warning-strong">
            <Icon icon="user-injured" class="mr-1 h-3 w-3" />Ya tiene una lesión abierta ({{ injuryWithLocation(openOf(p.squadPlayerId)!) }}, parte del
            {{ formatDate(openOf(p.squadPlayerId)!.startedOn) }}). Si es esta, «Es su lesión abierta» la deja como la de este partido; si no, descártala.
          </p>
        </div>
        <div v-if="canManage" class="flex shrink-0 flex-wrap justify-end gap-1">
          <button
            v-if="openOf(p.squadPlayerId)"
            type="button"
            class="btn-primary btn-sm"
            v-busy="busy"
            :disabled="busy"
            :title="busy ? BUSY_TITLE : 'Es la lesión que ya tiene registrada: queda como la de este partido y la posible lesión, registrada'"
            @click="emit('link', p)"
          >
            <Icon icon="link" class="mr-1 h-3 w-3" />Es su lesión abierta
          </button>
          <button
            v-else
            type="button"
            class="btn-primary btn-sm"
            v-busy="busy"
            :disabled="busy"
            :title="busy ? BUSY_TITLE : 'Registrar la lesión con lo que cuenta la crónica: lo revisas antes de guardar'"
            @click="emit('register', p)"
          >
            <Icon icon="user-injured" class="mr-1 h-3 w-3" />Registrar
          </button>
          <button type="button" class="btn-ghost btn-sm px-2.5" v-busy="busy" :disabled="busy" :title="busy ? BUSY_TITLE : 'No fue una lesión: deja de proponerse'" @click="emit('dismiss', p)">
            Descartar
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>
