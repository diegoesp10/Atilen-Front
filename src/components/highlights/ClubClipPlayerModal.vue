<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import { api } from '@/api';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import { useTicketedStream } from '@/components/highlights/useTicketedStream';
import { clipHolders, clipStretch, clipTitle } from '@/components/licensing/storageClips';
import type { ClubStorageClipDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';

/** Ver desde «Espacio de vídeo» un recorte de jugada de un equipo del club: solo el tramo, sin cargar el partido. */
const props = defineProps<{ open: boolean; clip: ClubStorageClipDto | null }>();
const emit = defineEmits<{ close: [] }>();

const VideoPlayer = defineAsyncComponent(() => import('@/components/videos/VideoPlayer.vue'));

const { src, error, loading, reload } = useTicketedStream(
  () => props.open,
  () => props.clip?.clipId ?? null,
  async (id) => api.videos.clubClipStreamUrl(await api.videos.clubClipTicket(id)),
);
</script>

<template>
  <Modal :open="open" :title="clip ? clipTitle(clip) : 'Jugada'" size="xl" @close="emit('close')">
    <template v-if="clip" #header>
      <div class="min-w-0">
        <h2 class="break-words text-lg font-bold text-slate-900">{{ clipTitle(clip) }}</h2>
        <p class="break-words text-xs text-slate-500">
          {{ clip.teamName }} · {{ clip.matchTitle }}<template v-if="clip.kickoffAt"> · {{ formatKickoff(clip.kickoffAt) }}</template>
        </p>
      </div>
    </template>

    <Alert v-if="error" kind="error">
      No se puede abrir la jugada: {{ error }}
      <button type="button" class="btn-ghost btn-sm ml-1 px-2 py-0.5" @click="reload">Reintentar</button>
    </Alert>
    <VideoPlayer v-else-if="src" :key="src" :src="src" type="video/mp4" :title="clip ? clipTitle(clip) : undefined" :start="0" />
    <div v-else class="flex aspect-video items-center justify-center rounded-xl bg-black px-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
      {{ loading ? 'Preparando la jugada…' : '' }}
    </div>

    <p v-if="clip" class="mt-3 break-words text-sm text-slate-700">{{ clipStretch(clip) }}</p>
    <p v-if="clip && clipHolders(clip)" class="mt-1 break-words text-xs text-slate-500">
      <Icon icon="user" class="mr-1.5 h-3 w-3 text-slate-400" />{{ clipHolders(clip) }}
    </p>
  </Modal>
</template>
