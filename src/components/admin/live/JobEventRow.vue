<script setup lang="ts">
import TeamCrest from '@/components/teams/TeamCrest.vue';
import type { JobEventDto } from '@/types/api';
import { formatTime } from '@/utils/format';
import { eventIcon, eventTone } from './liveDownloads';

/**
 * Una cosa que ha tocado un trabajo: su icono, el partido (si lo hay, con enlace) y la hora. `dense`, en letra pequeña,
 * para la pasada de actas dentro de su tarjeta.
 */
defineProps<{ event: JobEventDto; dense?: boolean }>();
</script>

<template>
  <li class="flex items-start" :class="dense ? 'gap-2 py-1.5' : 'gap-3 py-2 text-sm'">
    <Icon :icon="eventIcon[event.tone]" class="mt-0.5 shrink-0" :class="[dense ? 'h-3 w-3' : 'h-3.5 w-3.5', eventTone[event.tone]]" />
    <div class="min-w-0 flex-1">
      <RouterLink
        v-if="event.home && event.away && event.matchId"
        :to="{ name: 'match', params: { matchId: event.matchId } }"
        class="flex min-w-0 flex-wrap items-center gap-x-1.5 text-slate-500 pointer-coarse:min-h-tap hover:text-accent-400"
        :class="{ 'text-xs': !dense }"
      >
        <span class="flex min-w-0 items-center gap-1.5"><TeamCrest :src="event.home.crestUrl" :name="event.home.name" size="xs" /><span class="min-w-0 break-words">{{ event.home.name }} –</span></span>
        <span class="flex min-w-0 items-center gap-1.5"><span class="min-w-0 break-words">{{ event.away.name }}</span><TeamCrest :src="event.away.crestUrl" :name="event.away.name" size="xs" /></span>
      </RouterLink>
      <p class="break-words text-slate-800">{{ event.text }}</p>
    </div>
    <span class="shrink-0 text-right text-2xs tabular-nums text-slate-500" :class="dense ? 'w-10' : 'w-12'">{{ formatTime(event.at) }}</span>
  </li>
</template>
