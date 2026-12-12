<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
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
  <section class="card @container">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-semibold text-slate-900">Lo último descargado</h2>
        <p class="text-xs text-slate-500">Partidos, equipos nuevos, clasificaciones y plantillas según van llegando.</p>
      </div>
      <ChoiceToggle v-model="feedFilter" :options="feedFilters" label="Qué enseñar" size="xs" min-item="7.5rem" />
    </div>
    <p v-if="feed.length === 0" class="mt-4 text-sm text-slate-500">Nada en este filtro: los partidos sin cambios se ven en «Todo».</p>
    <TransitionGroup v-else tag="ul" name="feed" class="mt-3 max-h-[32rem] divide-y divide-line overflow-y-auto pr-1">
      <!-- En estrecho no caben los dos nombres a los lados del marcador: arriba, qué es y a qué hora, y debajo, en todo el
           ancho, el marcador y cada equipo en su línea (como en la cola de actas). -->
      <li v-for="event in feed" :key="event.id" class="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 text-sm @2xl:flex-nowrap">
        <Icon :icon="feedIcon[event.kind]" class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span v-if="event.kind === 'match'" class="w-9 shrink-0 text-xs font-semibold text-slate-500">J{{ event.matchday }}</span>
        <div
          v-if="event.kind === 'match' && event.home && event.away"
          class="order-last grid min-w-0 basis-full grid-cols-1 items-center gap-2 @2xl:order-none @2xl:flex-1 @2xl:basis-0 @2xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
        >
          <span class="flex min-w-0 flex-row-reverse items-center justify-end gap-2 @2xl:flex-row @2xl:text-right"><span class="min-w-0 break-words text-slate-800">{{ event.home.name }}</span><TeamCrest :src="event.home.crestUrl" :name="event.home.name" size="xs" /></span>
          <RouterLink v-if="event.matchId" :to="{ name: 'match', params: { matchId: event.matchId } }" class="row-start-1 inline-flex items-center justify-center justify-self-start rounded-md bg-surface-2 px-2 py-0.5 font-figures font-bold tabular-nums text-slate-900 pointer-coarse:min-h-tap pointer-coarse:min-w-tap hover:text-accent-400 @2xl:row-start-auto @2xl:justify-self-auto">
            {{ event.homeGoals !== null ? `${event.homeGoals} - ${event.awayGoals}` : 'vs' }}
          </RouterLink>
          <span class="flex min-w-0 items-center gap-2"><TeamCrest :src="event.away.crestUrl" :name="event.away.name" size="xs" /><span class="min-w-0 break-words text-slate-800">{{ event.away.name }}</span></span>
        </div>
        <div v-else class="order-last flex min-w-0 basis-full items-center gap-3 @2xl:order-none @2xl:flex-1 @2xl:basis-0">
          <TeamCrest v-if="event.home" :src="event.home.crestUrl" :name="event.home.name" size="xs" />
          <span class="min-w-0 flex-1 break-words text-slate-800">{{ event.text }}</span>
        </div>
        <span class="hidden shrink-0 text-xs text-slate-500 @2xl:inline">{{ event.league }}</span>
        <Badge v-if="event.change === 'new'" tone="green" class="shrink-0">Nuevo</Badge>
        <Badge v-else-if="event.change === 'updated'" tone="blue" class="shrink-0">Actualizado</Badge>
        <span class="ml-auto w-14 shrink-0 text-right text-2xs tabular-nums text-slate-500 @2xl:ml-0">{{ formatTime(event.at) }}</span>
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
