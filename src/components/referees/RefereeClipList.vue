<script setup lang="ts">
import { defineAsyncComponent, shallowRef } from 'vue';
import { api } from '@/api';
import { formatClipLength } from '@/components/highlights/highlights';
import RefereeVerdictBadge from '@/components/referees/RefereeVerdictBadge.vue';
import { refereeCallLabels, refereeVerdictLabels } from '@/components/referees/refereeClips';
import type { RefereeClipDto } from '@/types/api';

/**
 * Las jugadas que un equipo adjuntó a su nota a un árbitro: la portada con el acierto o el error, la decisión, el minuto y
 * lo que explica. Públicas, como la nota; la que retiró la administración sigue en su sitio, pero ya no se ve.
 */
defineProps<{ clips: RefereeClipDto[]; teamName: string }>();

const RefereeClipPlayerModal = defineAsyncComponent(() => import('@/components/referees/RefereeClipPlayerModal.vue'));
const playing = shallowRef<RefereeClipDto | null>(null);

const watchable = (clip: RefereeClipDto) => !clip.hidden && clip.status === 'Ready';
const unavailable = (clip: RefereeClipDto) => {
  if (clip.hidden) return 'Retirada por la administración';
  if (clip.status === 'Failed') return 'No se pudo preparar';
  return 'Preparándose…';
};
</script>

<template>
  <ul v-if="clips.length" class="mt-2 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2" aria-label="Jugadas adjuntas a la nota">
    <li v-for="clip in clips" :key="clip.id" class="min-w-0">
      <button
        v-if="watchable(clip)"
        type="button"
        class="group relative block aspect-video w-full overflow-hidden rounded-lg bg-navy-950"
        :aria-label="`Ver la jugada: ${refereeVerdictLabels[clip.verdict]} en ${refereeCallLabels[clip.call].toLowerCase()}`"
        @click="playing = clip"
      >
        <img v-if="clip.hasPoster" :src="api.referees.clipPosterUrl(clip.id)" alt="" loading="lazy" class="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
        <span class="absolute inset-0 flex items-center justify-center">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-scrim text-white"><Icon icon="play" class="ml-0.5 h-3 w-3" /></span>
        </span>
        <span class="absolute bottom-1 right-1 rounded bg-scrim px-1.5 py-0.5 font-figures text-2xs tabular-nums text-white">{{ formatClipLength(clip.durationSeconds) }}</span>
      </button>
      <div v-else class="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-line px-2 text-center text-2xs text-slate-500">
        <Icon :icon="clip.hidden ? 'eye-slash' : clip.status === 'Failed' ? 'triangle-exclamation' : 'hourglass-half'" class="mr-1.5 h-3 w-3 shrink-0" />{{ unavailable(clip) }}
      </div>
      <p class="mt-1 flex flex-wrap items-center gap-1 text-xs">
        <RefereeVerdictBadge :verdict="clip.verdict" />
        <span class="font-semibold text-slate-800">{{ refereeCallLabels[clip.call] }}</span>
        <span v-if="clip.minute != null" class="text-slate-500">· min. {{ clip.minute }}</span>
      </p>
      <p v-if="clip.note" class="mt-0.5 break-words text-xs leading-snug text-slate-600">{{ clip.note }}</p>
    </li>
  </ul>
  <RefereeClipPlayerModal v-if="playing" :clip="playing" :team-name="teamName" @close="playing = null" />
</template>
