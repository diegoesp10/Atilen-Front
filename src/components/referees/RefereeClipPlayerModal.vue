<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import Modal from '@/components/ui/Modal.vue';
import { formatClipLength } from '@/components/highlights/highlights';
import { refereeClipCaption } from '@/components/referees/refereeClips';
import { api } from '@/api';
import type { RefereeClipDto } from '@/types/api';

/**
 * Ver una jugada adjunta a la nota a un árbitro. Es pública como la nota: el reproductor va directo a su dirección, sin
 * ticket ni sesión (el servicio de vídeo responde con un enlace corto al recorte).
 */
const props = defineProps<{ clip: RefereeClipDto | null; teamName: string }>();
const emit = defineEmits<{ close: [] }>();

const VideoPlayer = defineAsyncComponent(() => import('@/components/videos/VideoPlayer.vue'));
const caption = computed(() => (props.clip ? refereeClipCaption(props.clip) : 'Jugada'));
</script>

<template>
  <Modal :open="!!clip" :title="caption" size="xl" @close="emit('close')">
    <template v-if="clip" #header>
      <div class="min-w-0">
        <h2 class="break-words text-lg font-bold text-slate-900">{{ caption }}</h2>
        <p class="break-words text-xs text-slate-500">Jugada que adjuntó {{ teamName }} a su nota · {{ formatClipLength(clip.durationSeconds) }}</p>
      </div>
    </template>
    <VideoPlayer v-if="clip" :key="clip.id" :src="api.referees.clipStreamUrl(clip.id)" type="video/mp4" :title="caption" :start="0" />
    <p v-if="clip?.note" class="mt-3 text-sm leading-relaxed text-slate-700">“{{ clip.note }}”</p>
  </Modal>
</template>
