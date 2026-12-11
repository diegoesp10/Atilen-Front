<script setup lang="ts">
import { computed } from 'vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { RosterEntryDto } from '@/types/api';
import { shirtNumberRows, type ShirtNumberRow, type ShirtNumberWearer } from '@/utils/shirtNumbers';

/**
 * Dorsales del equipo según las actas oficiales: quién ha llevado cada número y qué parte de su uso le toca a cada uno
 * (sus partidos con ese número entre todos los partidos en que salió). Nadie tiene un dorsal fijo, así que un mismo
 * número puede salir con varios jugadores (lo llevaron en jornadas distintas); los de un número suman 100 %.
 */
const props = defineProps<{ teamId: string; roster: RosterEntryDto[]; linked: boolean }>();

const rows = computed(() => shirtNumberRows(props.roster));

const matchesLabel = (matches: number) => `${matches} ${matches === 1 ? 'partido' : 'partidos'}`;

const wearerTitle = (row: ShirtNumberRow, player: ShirtNumberWearer) =>
  player.matches === row.matches
    ? `Solo ${player.entry.fullName} ha llevado el ${row.number}, en ${matchesLabel(player.matches)}`
    : `${player.entry.fullName} llevó el ${row.number} en ${player.matches} de los ${row.matches} partidos en que salió: el ${player.share} %`;
</script>

<template>
  <section v-if="rows.length" class="card">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div class="flex items-center gap-1">
        <h2 class="font-semibold text-slate-900">Dorsales</h2>
        <InfoTip label="Cómo se reparte cada dorsal">
          El porcentaje es la parte de los partidos en que salió ese número que le toca a cada jugador. Si el 8 se llevó en
          13 partidos, 9 de ellos con uno y 4 con otro, al primero le toca el 69 % y al segundo el 31 %. Los de un mismo
          número suman 100 %. Cuentan las actas oficiales de la temporada, haya jugado o se quedase en el banquillo, y solo
          los jugadores de la plantilla.
        </InfoTip>
      </div>
      <span class="text-xs text-slate-500">según las actas oficiales</span>
    </div>
    <p class="mt-1 text-xs text-slate-500">
      Nadie tiene un dorsal fijo: aquí está quién ha llevado cada número y qué parte de su uso le toca a cada uno.
    </p>

    <ul class="mt-3 divide-y divide-slate-100">
      <li v-for="row in rows" :key="row.number" class="flex gap-3 py-2">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 font-figures text-base font-extrabold tabular-nums text-slate-900">{{ row.number }}</span>
        <ul class="min-w-0 flex-1 space-y-1 self-center text-sm">
          <li
            v-for="(player, i) in row.wearers"
            :key="player.entry.id"
            class="flex flex-wrap items-baseline justify-between gap-x-3"
            :title="wearerTitle(row, player)"
          >
            <RouterLink
              v-if="linked"
              :to="{ name: 'player-card', params: { teamId, entryId: player.entry.id } }"
              class="min-w-0 break-words hover:text-brand-500 hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-tap pointer-coarse:items-center"
              :class="i === 0 ? 'font-medium text-slate-800' : 'text-slate-600'"
            >{{ player.entry.fullName }}</RouterLink>
            <span v-else class="min-w-0 break-words" :class="i === 0 ? 'font-medium text-slate-800' : 'text-slate-600'">{{ player.entry.fullName }}</span>
            <!-- Si el nombre no cabe al lado, las cifras bajan a su línea en vez de partirlo a media palabra. -->
            <span class="ml-auto shrink-0 whitespace-nowrap text-xs tabular-nums text-slate-500">
              {{ matchesLabel(player.matches) }} · <span class="font-semibold text-slate-700">{{ player.share }} %</span>
            </span>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>
