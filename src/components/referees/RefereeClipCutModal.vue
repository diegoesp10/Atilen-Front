<script setup lang="ts">
import { computed, defineAsyncComponent, reactive, ref, shallowRef, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import Modal from '@/components/ui/Modal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import ClipRangeFields from '@/components/highlights/ClipRangeFields.vue';
import {
  refereeCallOptions,
  refereeClipDraft,
  refereeClipLimits,
  refereeVerdictOptions,
  type RefereeClipDraft,
} from '@/components/referees/refereeClips';
import type VideoPlayerComponent from '@/components/videos/VideoPlayer.vue';
import { useClipRange } from '@/composables/useClipRange';
import type { MatchVideoDto, RefereeCallKind, RefereeCallVerdict, VideoTicketDto } from '@/types/api';

/**
 * Recortar del vídeo del partido una jugada para adjuntarla a la nota a un árbitro: un acierto o un error suyo. Solo sirve
 * el vídeo de este partido que subió el equipo que puntúa (la API lo vuelve a comprobar). La jugada no se guarda aquí:
 * queda preparada, y se recorta y publica al guardar la nota (o al añadirla a la nota ya puesta).
 */
const props = defineProps<{
  open: boolean;
  matchId: string;
  /** El equipo en cuyo nombre se puntúa: sus vídeos de este partido. */
  teamId: string;
  refereeName: string;
}>();
const emit = defineEmits<{ close: []; add: [draft: RefereeClipDraft] }>();

const VideoPlayer = defineAsyncComponent(() => import('@/components/videos/VideoPlayer.vue'));

// --- Los vídeos del equipo de este partido ---
const videos = shallowRef<MatchVideoDto[]>([]);
const loading = ref(false);
const loadError = ref<string | null>(null);
const videoId = ref<string | null>(null);
const video = computed(() => videos.value.find((v) => v.id === videoId.value) ?? null);
const teamVideos = (list: MatchVideoDto[]) =>
  list.filter((v) => v.teamId === props.teamId && v.access === 'Owner' && v.canWatch && v.status !== 'Failed');

let request = 0;
async function loadVideos() {
  const mine = ++request;
  loading.value = true;
  loadError.value = null;
  try {
    const list = teamVideos(await api.matches.videos(props.matchId));
    if (mine !== request) return;
    videos.value = list;
    videoId.value = list[0]?.id ?? null;
  } catch (e) {
    if (mine === request) loadError.value = errorMessage(e);
  } finally {
    if (mine === request) loading.value = false;
  }
}

// --- Reproducción: con su ticket, como en la pestaña de vídeo ---
const ticket = shallowRef<VideoTicketDto | null>(null);
const streamUrl = computed(() => (ticket.value ? api.videos.streamUrl(ticket.value) : null));
const player = shallowRef<InstanceType<typeof VideoPlayerComponent> | null>(null);
const setPlayer = (instance: unknown) => { player.value = (instance as InstanceType<typeof VideoPlayerComponent> | null) ?? null; };

async function openVideo(id: string) {
  ticket.value = null;
  loadError.value = null;
  try {
    const issued = await api.videos.ticket(id);
    if (videoId.value === id) ticket.value = issued;
  } catch (e) {
    if (videoId.value === id) loadError.value = errorMessage(e);
  }
}

// Verlo aquí también es verlo: cuenta como en la pestaña de vídeo, y si no se puede apuntar no se dice nada.
async function watched() {
  if (!ticket.value) return;
  try {
    await api.videos.recordView(ticket.value);
  } catch {
    /* el contador se queda como estaba */
  }
}

// --- La jugada ---
const range = useClipRange({
  player,
  durationSeconds: () => video.value?.durationSeconds,
  bounds: { minSeconds: refereeClipLimits.minSeconds, maxSeconds: refereeClipLimits.maxSeconds },
});
// Otro vídeo, otro tramo.
watch(videoId, (id) => {
  range.clear();
  if (id) void openVideo(id);
  else ticket.value = null;
});
const form = reactive({ verdict: 'Wrong' as RefereeCallVerdict, call: 'Foul' as RefereeCallKind, minute: '', note: '' });
const noteError = ref<string | null>(null);
watch(() => form.note, () => { noteError.value = null; });

const minute = computed<number | null | undefined>(() => {
  const text = form.minute.trim();
  if (!text) return null;
  const value = Number(text);
  return Number.isInteger(value) && value >= 0 && value <= refereeClipLimits.maxMinute ? value : undefined;
});
const canAdd = computed(() => !!video.value && range.ready && minute.value !== undefined);

const checking = ref(false);
async function add() {
  const current = video.value;
  if (!current || !canAdd.value || range.start == null || range.end == null) return;
  const note = form.note.trim();
  // Es pública como el comentario de la nota: la misma lista de palabras prohibidas, antes de dejarla en la nota.
  if (note) {
    checking.value = true;
    try {
      const check = await api.referees.checkComment(note);
      if (!check.allowed) {
        noteError.value = check.message ?? 'No se permiten palabras malsonantes ni insultos.';
        return;
      }
    } catch {
      // Si la comprobación falla, el guardado de la nota vuelve a mirarlo.
    } finally {
      checking.value = false;
    }
  }
  emit('add', refereeClipDraft({
    videoId: current.id,
    startSeconds: range.start,
    endSeconds: range.end,
    verdict: form.verdict,
    call: form.call,
    minute: minute.value ?? null,
    note: note || null,
  }, current.title));
  emit('close');
}

// Cada vez que se abre empieza de cero: otra jugada, quizá de otro árbitro.
watch(() => props.open, (open) => {
  request++;
  ticket.value = null;
  videoId.value = null;
  if (!open) return;
  range.clear();
  Object.assign(form, { verdict: 'Wrong', call: 'Foul', minute: '', note: '' });
  noteError.value = null;
  void loadVideos();
}, { immediate: true });
</script>

<template>
  <Modal :open="open" :title="`Adjuntar una jugada · ${refereeName}`" size="xl" @close="emit('close')">
    <template #header>
      <div class="flex min-w-0 items-center gap-1">
        <h2 class="break-words text-lg font-bold text-slate-900">Adjuntar una jugada a la nota de {{ refereeName }}</h2>
        <InfoTip label="Cómo se adjunta una jugada">
          Busca en el vídeo el momento, marca el inicio y el final mientras lo ves (o escríbelos: minuto y segundo del vídeo)
          y di si el árbitro acertó o se equivocó, y en qué. Dura de {{ refereeClipLimits.minSeconds }} a
          {{ refereeClipLimits.maxSeconds }} segundos. Se recorta al guardarla y será pública con la nota: la verá
          cualquiera, también sin cuenta, y cuenta en el espacio de vídeo de tu equipo. Solo vale el vídeo de este partido que
          subió tu equipo.
        </InfoTip>
      </div>
    </template>

    <LoadingState v-if="loading" label="Buscando el vídeo del partido" shape="lines" />
    <Alert v-else-if="loadError" kind="error">{{ loadError }}</Alert>
    <Alert v-else-if="videos.length === 0" kind="info">
      Tu equipo aún no ha subido el vídeo de este partido. Súbelo en la pestaña «Vídeo» del partido y vuelve aquí para recortar la jugada.
    </Alert>

    <div v-else class="space-y-4">
      <div v-if="videos.length > 1" class="max-w-md">
        <label class="label" for="referee-clip-video">Vídeo</label>
        <select id="referee-clip-video" v-model="videoId" class="input">
          <option v-for="option in videos" :key="option.id" :value="option.id">{{ option.title }}</option>
        </select>
      </div>

      <VideoPlayer v-if="streamUrl && video" :ref="setPlayer" :key="streamUrl" :src="streamUrl" :type="video.contentType" :title="video.title" @watched="watched" />
      <div v-else class="flex aspect-video items-center justify-center rounded-xl bg-black px-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
        Preparando el vídeo…
      </div>

      <ClipRangeFields v-model:start-text="range.startText" v-model:end-text="range.endText" :range="range" id-prefix="referee-clip" />

      <div class="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_7rem]">
        <div class="min-w-0">
          <span class="label">El árbitro</span>
          <ChoiceToggle v-model="form.verdict" :options="refereeVerdictOptions" label="El árbitro acertó o se equivocó" />
        </div>
        <div class="min-w-0">
          <label class="label" for="referee-clip-call">Decisión</label>
          <select id="referee-clip-call" v-model="form.call" class="input">
            <option v-for="option in refereeCallOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>
        <div class="min-w-0">
          <label class="label" for="referee-clip-minute">Minuto</label>
          <input
            id="referee-clip-minute"
            v-model="form.minute"
            class="input font-figures tabular-nums"
            inputmode="numeric"
            placeholder="Opcional"
            autocomplete="off"
            :aria-invalid="minute === undefined"
            :class="minute === undefined ? 'border-danger' : ''"
          />
        </div>
      </div>
      <p v-if="minute === undefined" class="field-error -mt-2">El minuto del partido va de 0 a {{ refereeClipLimits.maxMinute }}.</p>

      <div>
        <label class="label" for="referee-clip-note">Qué se ve <span class="font-normal text-slate-500">(opcional)</span></label>
        <textarea
          id="referee-clip-note"
          v-model="form.note"
          rows="2"
          :maxlength="refereeClipLimits.noteLength"
          class="input w-full text-sm"
          placeholder="Por ejemplo: el defensa toca balón antes que al delantero"
          :aria-invalid="!!noteError"
          :class="noteError ? 'border-danger' : ''"
        />
        <p v-if="noteError" class="field-error">{{ noteError }}</p>
        <p class="mt-1 flex items-start gap-1.5 text-xs text-warning">
          <Icon icon="triangle-exclamation" class="mt-0.5 h-3 w-3 shrink-0" />
          Será pública con la nota: solo lo que pasó en el partido, sin palabras malsonantes ni insultos.
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button type="button" class="btn-ghost btn-sm" @click="emit('close')">Cancelar</button>
        <button v-busy="checking" type="button" class="btn-primary btn-sm" :disabled="!canAdd || checking" @click="add">
          <Icon icon="paperclip" class="mr-1.5 h-3 w-3" />Adjuntar a la nota
        </button>
      </div>
    </template>
  </Modal>
</template>
