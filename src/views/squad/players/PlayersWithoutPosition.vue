<script setup lang="ts">
import PlayerName from '@/components/players/PlayerName.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { Position, SquadPlayerDto } from '@/types/api';
import { positionOptions } from '@/utils/format';

/**
 * La federación no publica la posición de todos: hasta que el club se la pone, salen arriba con su selector. Lo que se
 * elige lo guarda la página.
 */
defineProps<{ players: SquadPlayerDto[]; busy: boolean }>();
const emit = defineEmits<{ setPosition: [player: SquadPlayerDto, position: Position | null] }>();
</script>

<template>
  <section class="card mb-6 border-warning-line">
    <h2 class="flex items-center gap-2 font-semibold text-slate-900">
      <Icon icon="triangle-exclamation" class="h-4 w-4 text-warning" />
      {{ players.length }} {{ players.length === 1 ? 'jugador sin posición' : 'jugadores sin posición' }}
    </h2>
    <p class="mt-1 text-xs text-slate-500">
      La federación no publica la posición de todos sus jugadores: pónsela tú. La convocatoria y el acta los agrupan por posición y la
      nota de cada partido depende de ella. Si la federación la publica más adelante, se pone sola.
    </p>
    <!-- En rejilla: en una pantalla ancha cada selector queda junto a su jugador, no al otro lado de la página. -->
    <ul class="mt-3 grid grid-cols-1 gap-x-8 lg:grid-cols-2 2xl:grid-cols-3">
      <li v-for="player in players" :key="player.id" class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2">
        <PlayerName :name="player.fullName" :photo-url="player.photoUrl" size="sm" class="font-medium text-slate-800" />
        <SearchSelect
          class="w-48"
          size="sm"
          :aria-label="`Posición de ${player.fullName}`"
          placeholder="Elige su posición"
          :model-value="null"
          :options="positionOptions"
          :disabled="busy"
          @update:model-value="emit('setPosition', player, $event as Position | null)"
        />
      </li>
    </ul>
  </section>
</template>
