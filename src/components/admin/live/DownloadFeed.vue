<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import type { SyncEventDto } from '@/types/api';
import { formatTime } from '@/utils/format';
import { feedFilters, feedIcon, filterFeed, type FeedFilter } from './liveDownloads';

/**
 * Lo último que ha traído la descarga de las ligas (partidos, equipos nuevos, clasificaciones y plantillas), con su
 * filtro (`filter`), que guarda el panel para que siga igual si la lista se vacía al empezar otra pasada.
 */
const props = defineProps<{ events: SyncEventDto[] }>();
const feedFilter = defineModel<FeedFilter>('filter', { required: true });
const feed = computed(() => filterFeed(props.events, feedFilter.value));
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-semibold text-slate-900">Lo último descargado</h2>
        <p class="text-xs text-slate-500">Partidos, equipos nuevos, clasificaciones y plantillas según van llegando.</p>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="item in feedFilters"
          :key="item.value"
          type="button"
          class="rounded-full border px-3 py-1 text-xs"
          :class="feedFilter === item.value ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600 hover:border-brand-400/60'"
          @click="feedFilter = item.value"
        >{{ item.label }}</button>
      </div>
    </div>
    <p v-if="feed.length === 0" class="mt-4 text-sm text-slate-500">Nada en este filtro: los partidos sin cambios se ven en «Todo».</p>
    <TransitionGroup v-else tag="ul" name="feed" class="mt-3 max-h-[32rem] divide-y divide-line overflow-y-auto pr-1">
      <li v-for="event in feed" :key="event.id" class="flex items-center gap-3 py-2 text-sm">
        <Icon :icon="feedIcon[event.kind]" class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <template v-if="event.kind === 'match' && event.home && event.away">
          <span class="w-9 shrink-0 text-xs font-semibold text-slate-500">J{{ event.matchday }}</span>
          <div class="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <span class="flex min-w-0 items-center justify-end gap-2 text-right"><span class="min-w-0 break-words text-slate-800">{{ event.home.name }}</span><TeamCrest :src="event.home.crestUrl" :name="event.home.name" size="xs" /></span>
            <RouterLink v-if="event.matchId" :to="{ name: 'match', params: { matchId: event.matchId } }" class="rounded-md bg-surface-2 px-2 py-0.5 font-figures font-bold tabular-nums text-slate-900 hover:text-accent-400">
              {{ event.homeGoals !== null ? `${event.homeGoals} - ${event.awayGoals}` : 'vs' }}
            </RouterLink>
            <span class="flex min-w-0 items-center gap-2"><TeamCrest :src="event.away.crestUrl" :name="event.away.name" size="xs" /><span class="min-w-0 break-words text-slate-800">{{ event.away.name }}</span></span>
          </div>
        </template>
        <template v-else>
          <TeamCrest v-if="event.home" :src="event.home.crestUrl" :name="event.home.name" size="xs" />
          <span class="min-w-0 flex-1 break-words text-slate-800">{{ event.text }}</span>
        </template>
        <span class="hidden shrink-0 text-xs text-slate-500 md:inline">{{ event.league }}</span>
        <Badge v-if="event.change === 'new'" tone="green" class="shrink-0">Nuevo</Badge>
        <Badge v-else-if="event.change === 'updated'" tone="blue" class="shrink-0">Actualizado</Badge>
        <span class="w-14 shrink-0 text-right text-2xs tabular-nums text-slate-500">{{ formatTime(event.at) }}</span>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.feed-enter-active {
  transition: all 0.45s ease;
}
.feed-enter-from {
  opacity: 0;
  transform: translateY(-8px);
  background-color: rgb(59 130 246 / 0.15);
}
</style>
