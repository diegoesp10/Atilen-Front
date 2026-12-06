<script setup lang="ts">
import { defineAsyncComponent, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import { formatClipLength, highlightKindLabels } from '@/components/highlights/highlights';
import type { HighlightDto } from '@/types/highlights';
import { formatKickoff } from '@/utils/format';

/** Ver una jugada de la biblioteca: el recorte, con su ticket (el reproductor no puede mandar el JWT), como los vídeos. */
const props = defineProps<{ open: boolean; highlight: HighlightDto | null }>();
const emit = defineEmits<{ close: [] }>();

const VideoPlayer = defineAsyncComponent(() => import('@/components/videos/VideoPlayer.vue'));

const src = ref<string | null>(null);
const error = ref<string | null>(null);
const loading = ref(false);

let request = 0;
async function load(highlight: HighlightDto) {
  const mine = ++request;
  loading.value = true;
  error.value = null;
  try {
    const ticket = await api.highlights.ticket(highlight.id);
    if (mine === request) src.value = api.highlights.streamUrl(ticket);
  } catch (e) {
    if (mine === request) error.value = errorMessage(e);
  } finally {
    if (mine === request) loading.value = false;
  }
}

watch(() => [props.open, props.highlight?.id] as const, ([open]) => {
  request++;
  src.value = null;
  error.value = null;
  loading.value = false;
  if (open && props.highlight) void load(props.highlight);
}, { immediate: true });
</script>

<template>
  <Modal :open="open" :title="highlight?.title ?? 'Jugada'" size="xl" @close="emit('close')">
    <template v-if="highlight" #header>
      <div class="min-w-0">
        <h2 class="break-words text-lg font-bold text-slate-900">{{ highlight.title }}</h2>
        <p class="break-words text-xs text-slate-500">
          {{ highlightKindLabels[highlight.kind] }} · {{ highlight.matchTitle }}<template v-if="highlight.kickoffAt"> · {{ formatKickoff(highlight.kickoffAt) }}</template>
          · {{ formatClipLength(highlight.durationSeconds) }}
        </p>
      </div>
    </template>

    <Alert v-if="error" kind="error">
      No se puede abrir la jugada: {{ error }}
      <button v-if="highlight" type="button" class="btn-ghost btn-sm ml-1 px-2 py-0.5" @click="load(highlight)">Reintentar</button>
    </Alert>
    <VideoPlayer v-else-if="src" :key="src" :src="src" type="video/mp4" :title="highlight?.title" :start="0" />
    <div v-else class="flex aspect-video items-center justify-center rounded-xl bg-black px-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
      {{ loading ? 'Preparando la jugada…' : '' }}
    </div>

    <p v-if="highlight?.players.length" class="mt-3 text-sm text-slate-700">
      <Icon icon="user" class="mr-1.5 h-3 w-3 text-slate-400" />{{ highlight.players.map((p) => p.name).join(', ') }}
    </p>
  </Modal>
</template>
