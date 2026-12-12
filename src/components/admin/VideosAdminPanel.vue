<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import StatCard from '@/components/ui/StatCard.vue';
import type { AdminVideoDto, AdminVideosDto, VideoStorageCheckDto } from '@/types/api';
import { formatBytes } from '@/utils/format';
import AnalysisFailuresCard from './videos/AnalysisFailuresCard.vue';
import StorageCheckSection from './videos/StorageCheckSection.vue';
import VideosListSection from './videos/VideosListSection.vue';
import { useVideoFilters } from './videos/useVideoFilters';
import { storageLabelOf, videoDetail } from './videos/videosAdmin';

const VideoPlayer = defineAsyncComponent(() => import('@/components/videos/VideoPlayer.vue'));
const VideoAnalysisAdminModal = defineAsyncComponent(() => import('./VideoAnalysisAdminModal.vue'));

/**
 * «Vídeos» del administrador: todos los vídeos de la web con su club, quién los subió, lo que ocupan y dónde está cada
 * archivo (en Cloudflare R2, dentro de la carpeta del entorno), con su reproductor. Los fallos del Ojeador por causa y versión,
 * y el análisis de cada vídeo por dentro (tiempos de cada etapa y salida de error). Y la revisión del almacén: archivos sin
 * vídeo (sobrantes, que se pueden borrar pasadas 24 horas) y vídeos cuyo archivo falta. Todo lo sirve el servicio de vídeo.
 * Las piezas van en `videos/`: los filtros (`useVideoFilters`), la lista, los fallos y la revisión del almacén.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const data = shallowRef<AdminVideosDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

function fail(e: unknown) {
  if (e instanceof ApiError && e.status === 401) emit('unauthorized');
  else error.value = errorMessage(e);
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    data.value = await adminApi.videos(props.token);
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

// La revisión del almacén (en su apartado) también dice dónde se guardan, si aún no han llegado los vídeos.
const check = shallowRef<VideoStorageCheckDto | null>(null);
const storageLabel = computed(() => storageLabelOf(data.value?.storage ?? check.value?.storage));

const videos = computed(() => data.value?.videos ?? []);
const { clubFilter, statusFilter, causeFilter, clubOptions, statusOptions, analysisFailures, causeOptions, failuresByAnalyzer, rows, filteredBytes, hasFilters, clearFilters } =
  useVideoFilters(videos);

const working = computed(() => videos.value.filter((v) => v.status === 'Uploaded' || v.status === 'Processing').length);

// --- El análisis por dentro ---
const inspecting = shallowRef<AdminVideoDto | null>(null);

// --- Reproductor ---
const playing = shallowRef<{ video: AdminVideoDto; src: string } | null>(null);
const opening = ref<string | null>(null);
async function play(v: AdminVideoDto) {
  opening.value = v.id;
  error.value = null;
  try {
    const ticket = await adminApi.videoTicket(props.token, v.id);
    playing.value = { video: v, src: api.videos.streamUrl(ticket) };
  } catch (e) {
    fail(e);
  } finally {
    opening.value = null;
  }
}
</script>

<template>
  <section class="space-y-6">
    <div class="card space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="font-semibold text-slate-900">Vídeos</h2>
          <p class="text-xs text-slate-500">
            Todos los vídeos de la web, de qué club son, quién los subió, lo que ocupan y dónde está cada archivo. Los puedes ver sin pase y
            no cuentan como visualización.
          </p>
          <p v-if="storageLabel" class="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-600">
            <Icon :icon="storageLabel.icon" class="h-3 w-3 text-brand-500" />
            <span>Se guardan en <strong class="font-semibold text-slate-900">{{ storageLabel.title }}</strong></span>
            <span class="min-w-0 text-slate-500 [overflow-wrap:anywhere]">· {{ storageLabel.place }}</span>
          </p>
        </div>
        <button type="button" class="btn-ghost btn-sm" :disabled="loading" @click="load"><Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Actualizar</button>
      </div>
    </div>

    <Alert v-if="error" kind="error">{{ error }}</Alert>
    <LoadingState v-if="loading && !data" label="Cargando los vídeos" shape="table" />

    <template v-else-if="data">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Vídeos" :value="data.videos.length" :hint="working ? `${working} en cola o comprimiéndose` : 'Ninguno pendiente de comprimir'" />
        <StatCard label="Ocupan" :value="formatBytes(data.totalBytes)" :hint="data.savedBytes ? `Ahorrado al comprimir ${formatBytes(data.savedBytes)}` : undefined" accent />
        <StatCard label="Subidas a medias" :value="data.uploadsInProgress" :hint="data.uploadsInProgress ? `${formatBytes(data.uploadBytes)} recibidos` : 'Ninguna abierta'" />
      </div>

      <AnalysisFailuresCard v-if="analysisFailures.length" v-model:cause="causeFilter" :count="analysisFailures.length" :cause-options="causeOptions" :by-analyzer="failuresByAnalyzer" />

      <VideosListSection
        v-model:club="clubFilter"
        v-model:status="statusFilter"
        :total="data.videos.length"
        :rows="rows"
        :club-options="clubOptions"
        :status-options="statusOptions"
        :has-filters="hasFilters"
        :filtered-bytes="filteredBytes"
        :opening="opening"
        @clear="clearFilters"
        @inspect="inspecting = $event"
        @play="play"
      />
    </template>

    <!-- Revisión del almacén -->
    <StorageCheckSection v-model:check="check" :token="token" @unauthorized="emit('unauthorized')" />

    <VideoAnalysisAdminModal v-if="inspecting" :key="inspecting.id" :token="token" :video="inspecting" @close="inspecting = null" @unauthorized="emit('unauthorized')" />

    <Modal v-if="playing" :open="!!playing" :title="playing.video.title" size="xl" @close="playing = null">
      <VideoPlayer :key="playing.src" :src="playing.src" :type="playing.video.contentType" :title="playing.video.title" />
      <p class="mt-2 text-xs text-slate-500">{{ playing.video.clubName ?? playing.video.teamName }} · {{ videoDetail(playing.video) }} · {{ formatBytes(playing.video.sizeBytes) }}</p>
    </Modal>
  </section>
</template>
