<script setup lang="ts">
import { computed, ref } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import HighlightCard from '@/components/highlights/HighlightCard.vue';
import type { ClubHighlightPlayerDto, HighlightDto } from '@/types/highlights';
import { positionShortLabels } from '@/utils/format';

/**
 * Un jugador en las jugadas del club: cuántas le cubre ahora el club de las que le corresponden y, al abrirlo, sus jugadas
 * de los vídeos del club (solo para verlas). El que ya no está en el club no cuenta: lo dice en vez de la barra.
 */
const props = defineProps<{ player: ClubHighlightPlayerDto; perPlayer: number }>();
const emit = defineEmits<{ play: [highlight: HighlightDto] }>();

const open = ref(false);
const full = computed(() => props.player.inClub && props.perPlayer > 0 && props.player.covered >= props.perPlayer);
const percent = computed(() => (props.perPlayer > 0 ? Math.min(100, Math.round((props.player.covered / props.perPlayer) * 100)) : 0));
const count = computed(() => props.player.highlights.length);
const coverNote = (h: HighlightDto) => (h.coveredBy ? 'La cubre el club' : 'No cuenta para el club');
</script>

<template>
  <li class="py-3">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div class="flex min-w-0 flex-1 basis-40 items-baseline gap-2">
        <span class="break-words font-medium text-slate-900">{{ player.name }}</span>
        <span v-if="player.position" class="shrink-0 text-xs text-slate-500">{{ positionShortLabels[player.position] }}</span>
      </div>

      <div v-if="player.inClub" class="w-40 shrink-0">
        <div class="flex items-baseline justify-between gap-2 text-xs">
          <span :class="full ? 'font-semibold text-warning' : 'text-slate-600'">{{ full ? 'Sin sitio' : 'Cubiertas' }}</span>
          <span class="font-figures font-semibold tabular-nums text-slate-900">{{ player.covered }} de {{ perPlayer }}</span>
        </div>
        <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
          <div class="h-full rounded-full" :class="full ? 'bg-warning' : 'bg-brand-500'" :style="{ width: `${percent}%` }" />
        </div>
      </div>
      <Badge v-else tone="slate">Ya no está en el club</Badge>

      <button
        type="button"
        class="btn-ghost btn-sm shrink-0 py-1"
        :disabled="count === 0"
        :aria-expanded="open"
        @click="open = !open"
      >
        <Icon :icon="open ? 'chevron-up' : 'chevron-down'" class="mr-1.5 h-2.5 w-2.5" />
        {{ count === 0 ? 'Ninguna jugada' : count === 1 ? '1 jugada' : `${count} jugadas` }}
      </button>
    </div>

    <ul v-if="open && count > 0" class="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <li v-for="h in player.highlights" :key="h.id" class="flex min-w-0">
        <HighlightCard :highlight="h" readonly :cover-note="coverNote(h)" class="w-full" @play="emit('play', h)" />
      </li>
    </ul>
  </li>
</template>
