<script setup lang="ts">
import { ref, toRef } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import DownloadFeed from './live/DownloadFeed.vue';
import FootballSyncCard from './live/FootballSyncCard.vue';
import JobDetailCard from './live/JobDetailCard.vue';
import LeaguesProgress from './live/LeaguesProgress.vue';
import LiveJobTiles from './live/LiveJobTiles.vue';
import SheetQueue from './live/SheetQueue.vue';
import SheetsSummaryCard from './live/SheetsSummaryCard.vue';
import type { FeedFilter } from './live/liveDownloads';
import { useJobReveal } from './live/useJobReveal';
import { useLiveDownloads } from './live/useLiveDownloads';

/**
 * Descargas en directo: todos los trabajos en segundo plano de un vistazo y, en detalle, lo que va trayendo la
 * sincronización de las ligas (cada liga con su fase y cifras, y los partidos, equipos, clasificaciones y plantillas según
 * llegan), la cola de actas pedidas a la federación partido a partido (con sus límites, la pausa si la hay y cuándo
 * terminaría) y lo que van tocando los demás trabajos (árbitros, plazas, actas de la semana, avisos). Con `focus` se
 * abre en el apartado del trabajo que se acaba de lanzar.
 * Las tarjetas van en `live/`, con sus cuentas (`liveDownloads.ts`), los datos al día (`useLiveDownloads`) y el salto a
 * cada apartado (`useJobReveal`).
 */
const props = defineProps<{ token: string; focus?: string | null }>();
const emit = defineEmits<{ unauthorized: [] }>();

const {
  data,
  error,
  now,
  busy,
  football,
  sheets,
  jobs,
  sheetsJob,
  sheetsFeed,
  otherJobs,
  paused,
  sheetCounts,
  sheetTotal,
  sheetFinished,
  sheetState,
  load,
  clearQueue,
} = useLiveDownloads(toRef(props, 'token'), { onUnauthorized: () => emit('unauthorized'), onLoaded: () => revealFocus() });
const { highlighted, reveal, revealFocus } = useJobReveal(() => props.focus, () => !!data.value);
// El filtro de lo último descargado: aquí y no en su tarjeta, que desaparece mientras la lista está vacía.
const feedFilter = ref<FeedFilter>('changes');

defineExpose({ load });
</script>

<template>
  <div class="space-y-6">
    <Alert v-if="error" kind="error">{{ error }}</Alert>
    <LoadingState v-if="!data && !error" label="Cargando las descargas" shape="page" />

    <template v-if="data && football && sheets">
      <!-- Todos los trabajos de un vistazo; cada tarjeta lleva a su apartado -->
      <LiveJobTiles :jobs="jobs" :sheets="sheets" :now="now" @reveal="reveal" />

      <!-- Resumen: las dos descargas -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FootballSyncCard :football="football" :now="now" :highlighted="highlighted === 'football-data'" />
        <SheetsSummaryCard
          :sheets="sheets"
          :sheets-job="sheetsJob"
          :sheets-feed="sheetsFeed"
          :sheet-state="sheetState"
          :paused="paused"
          :sheet-total="sheetTotal"
          :sheet-finished="sheetFinished"
          :highlighted="highlighted === 'official-sheets'"
        />
      </div>

      <!-- Ligas -->
      <LeaguesProgress v-if="football.leagues.length" :leagues="football.leagues" />

      <!-- Lo último descargado -->
      <DownloadFeed v-if="football.feed.length" v-model:filter="feedFilter" :events="football.feed" />

      <!-- Cola de actas -->
      <SheetQueue
        :sheets="sheets"
        :sheet-state="sheetState"
        :sheet-counts="sheetCounts"
        :sheet-total="sheetTotal"
        :sheet-finished="sheetFinished"
        :paused="paused"
        :busy="busy"
        :now="now"
        @clear="clearQueue"
      />

      <!-- Los demás trabajos: avance y lo último que han tocado -->
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <JobDetailCard
          v-for="live in otherJobs"
          :key="live.job.name"
          :live="live"
          :token="token"
          :now="now"
          :highlighted="highlighted === live.job.name"
          :reload="load"
          @unauthorized="emit('unauthorized')"
        />
      </div>
    </template>
  </div>
</template>
