<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref, shallowRef, watch } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import { formatClipLength } from '@/components/highlights/highlights';
import RefereeVerdictBadge from '@/components/referees/RefereeVerdictBadge.vue';
import { refereeCallLabels } from '@/components/referees/refereeClips';
import { confirmDialog } from '@/composables/useConfirm';
import type { CommentFilter, RefereeClipAdminDto, RefereeClipDto, RefereeClipsAdminDto } from '@/types/api';
import { formatDate, formatKickoff, officialRoleLabels, raterLabel } from '@/utils/format';

/**
 * Moderación de las jugadas que los equipos adjuntan a sus notas a los árbitros: se ven como en público y se pueden
 * retirar (imágenes que no son del partido, de alguien que no quiere salir, una explicación ofensiva…). La nota y las
 * demás jugadas siguen; la retirada se conserva y se puede volver a publicar. Una retirada ya no se puede ver, tampoco aquí.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: []; notice: [message: string] }>();

const RefereeClipPlayerModal = defineAsyncComponent(() => import('@/components/referees/RefereeClipPlayerModal.vue'));

const filters: { value: CommentFilter; label: string }[] = [
  { value: 'All', label: 'Todas' },
  { value: 'Flagged', label: 'Con palabras prohibidas' },
  { value: 'Hidden', label: 'Retiradas' },
  { value: 'Visible', label: 'Publicadas' },
];
const filter = ref<CommentFilter>('All');
const search = ref('');
const clips = shallowRef<RefereeClipsAdminDto | null>(null);
const loading = ref(false);
const toggling = ref<string | null>(null);
const error = ref<string | null>(null);

async function guard<T>(action: () => Promise<T>): Promise<T | undefined> {
  try {
    error.value = null;
    return await action();
  } catch (e) {
    if ((e as { status?: number }).status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
    return undefined;
  }
}

async function load() {
  loading.value = true;
  const result = await guard(() => adminApi.refereeClips(props.token, filter.value, search.value.trim()));
  if (result) clips.value = result;
  loading.value = false;
}
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(filter, load);
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(load, 300);
});
onMounted(load);

async function toggle(clip: RefereeClipAdminDto) {
  const hide = !clip.hidden;
  const what = `La jugada (${refereeCallLabels[clip.call].toLowerCase()}) que adjuntó ${clip.teamName} a su nota a ${clip.refereeName}`;
  const ok = await confirmDialog(hide
    ? {
      title: 'Retirar la jugada',
      message: `${what} dejará de verse y saldrá como retirada por la administración. La nota y las demás jugadas se mantienen.`,
      confirmLabel: 'Retirar jugada',
      danger: true,
    }
    : {
      title: 'Volver a publicar la jugada',
      message: `${what} volverá a verse en público.`,
      confirmLabel: 'Volver a publicarla',
    });
  if (!ok) return;
  toggling.value = clip.clipId;
  const updated = await guard(() => adminApi.setRefereeClipHidden(props.token, clip.clipId, hide));
  toggling.value = null;
  if (!updated) return;
  emit('notice', hide ? 'Jugada retirada: la nota sigue publicada.' : 'Jugada publicada de nuevo.');
  await load();
}

// Se ve con el mismo reproductor que en público (solo las publicadas y listas).
const playing = shallowRef<{ clip: RefereeClipDto; teamName: string } | null>(null);
const watchable = (clip: RefereeClipAdminDto) => !clip.hidden && clip.status === 'Ready';
function play(clip: RefereeClipAdminDto) {
  playing.value = {
    clip: {
      id: clip.clipId,
      verdict: clip.verdict,
      call: clip.call,
      minute: clip.minute,
      note: clip.note,
      durationSeconds: clip.durationSeconds,
      status: clip.status,
      hasPoster: true,
      hidden: clip.hidden,
    },
    teamName: clip.teamName,
  };
}
</script>

<template>
  <section class="card">
    <div class="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="font-semibold text-slate-900">Jugadas adjuntas a las notas</h2>
        <p class="max-w-3xl text-xs text-slate-500">
          Los equipos adjuntan a su nota jugadas del vídeo del partido (aciertos o errores del árbitro) y se ven en público. Retira las que no
          respeten las normas: la nota sigue publicada y en público sale «jugada retirada por la administración». Una retirada ya no se puede ver.
        </p>
      </div>
      <div v-if="clips" class="flex flex-wrap gap-2 text-xs">
        <Badge tone="slate">{{ clips.total }} jugadas</Badge>
        <Badge :tone="clips.flagged ? 'red' : 'green'">{{ clips.flagged }} con palabras prohibidas</Badge>
        <Badge tone="amber">{{ clips.hidden }} retiradas</Badge>
      </div>
    </div>

    <Alert v-if="error" kind="error" class="mb-3">{{ error }}</Alert>

    <div class="mb-3 flex flex-wrap items-center gap-2">
      <label class="relative w-full sm:w-64">
        <span class="sr-only">Buscar jugada</span>
        <Icon icon="magnifying-glass" class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input v-model="search" type="search" class="input w-full py-1.5 pl-9 text-sm" placeholder="Explicación, árbitro, equipo o quién la puso" />
      </label>
      <button
        v-for="option in filters"
        :key="option.value"
        type="button"
        class="rounded-full border px-3 py-1 text-xs"
        :class="filter === option.value ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600'"
        @click="filter = option.value"
      >{{ option.label }}</button>
      <button v-busy="loading" type="button" class="btn-ghost text-xs" :disabled="loading" title="Actualizar" @click="load">
        <Icon icon="rotate-right" class="h-3 w-3" />
      </button>
    </div>

    <p v-if="clips && clips.clips.length === 0" class="text-sm text-slate-500">
      {{ clips.total === 0 ? 'Todavía no hay jugadas adjuntas a las notas a los árbitros.' : 'Ninguna jugada en este filtro.' }}
    </p>
    <ul v-else-if="clips" class="max-h-[48rem] space-y-2 overflow-y-auto pr-1">
      <li
        v-for="clip in clips.clips"
        :key="clip.clipId"
        class="rounded-xl border p-3"
        :class="clip.flaggedTerms.length ? 'border-danger-line bg-danger-soft' : 'border-line bg-surface-2'"
      >
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0 text-xs text-slate-500">
            <p class="flex flex-wrap items-center gap-1">
              <RefereeVerdictBadge :verdict="clip.verdict" />
              <strong class="text-slate-800">{{ refereeCallLabels[clip.call] }}</strong>
              <template v-if="clip.minute != null">· min. {{ clip.minute }}</template>
              · {{ formatClipLength(clip.durationSeconds) }}
            </p>
            <p class="mt-1">
              <strong class="text-slate-800">{{ clip.teamName }}</strong>
              <template v-if="clip.score != null"> puntuó con un <strong class="text-slate-800">{{ clip.score }}</strong></template>
              a {{ clip.refereeName }} ({{ officialRoleLabels[clip.role].toLowerCase() }})
            </p>
            <p>{{ clip.homeTeamName }} – {{ clip.awayTeamName }} · {{ formatDate(clip.kickoffAt) }} · por {{ raterLabel(clip.ratedBy) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Badge v-if="clip.hidden" tone="amber">Retirada{{ clip.hiddenAt ? ` el ${formatKickoff(clip.hiddenAt)}` : '' }}</Badge>
            <Badge v-else-if="clip.status === 'Failed'" tone="red">No se pudo preparar</Badge>
            <Badge v-else-if="clip.status !== 'Ready'" tone="slate">Preparándose</Badge>
            <button v-if="watchable(clip)" type="button" class="btn-ghost text-xs" @click="play(clip)">
              <Icon icon="play" class="h-3 w-3" />Ver
            </button>
            <button
              v-busy="toggling === clip.clipId"
              type="button"
              class="text-xs"
              :class="clip.hidden ? 'btn-ghost' : 'btn-ghost-danger'"
              :disabled="toggling !== null"
              @click="toggle(clip)"
            >
              <Icon :icon="clip.hidden ? 'eye' : 'eye-slash'" class="h-3 w-3" />{{ clip.hidden ? 'Volver a publicar' : 'Retirar jugada' }}
            </button>
          </div>
        </div>
        <p v-if="clip.note" class="mt-2 text-sm leading-relaxed" :class="clip.hidden ? 'text-slate-500 line-through' : 'text-slate-700'">“{{ clip.note }}”</p>
        <p v-if="clip.flaggedTerms.length" class="mt-1 flex flex-wrap items-center gap-1 text-xs text-danger">
          Contiene:
          <span v-for="term in clip.flaggedTerms" :key="term" class="rounded bg-danger-soft px-1.5 py-0.5 font-semibold">{{ term }}</span>
        </p>
      </li>
    </ul>

    <RefereeClipPlayerModal v-if="playing" :clip="playing.clip" :team-name="playing.teamName" @close="playing = null" />
  </section>
</template>
