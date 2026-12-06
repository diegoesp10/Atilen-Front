<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import HighlightPoster from '@/components/highlights/HighlightPoster.vue';
import {
  formatClipLength,
  highlightKindIcons,
  highlightKindLabels,
  highlightKindOrder,
  highlightStatusLabels,
  isPreparing,
} from '@/components/highlights/highlights';
import { confirmDialog } from '@/composables/useConfirm';
import { useLivePoll } from '@/composables/useLivePoll';
import type { HighlightDto, HighlightKind } from '@/types/highlights';
import { formatKickoff } from '@/utils/format';

// Las ventanas (y el reproductor que lleva la de ver) se descargan al abrirlas.
const HighlightPlayerModal = defineAsyncComponent(() => import('@/components/highlights/HighlightPlayerModal.vue'));
const HighlightEditModal = defineAsyncComponent(() => import('@/components/highlights/HighlightEditModal.vue'));
const HighlightSendModal = defineAsyncComponent(() => import('@/components/highlights/HighlightSendModal.vue'));

/**
 * La biblioteca de jugadas de la cuenta (técnico o jugador): las que guardó del vídeo de sus partidos y las que le mandó
 * el cuerpo técnico. Se ven, se renombran, el técnico se las manda a sus jugadores y se quitan. Mientras alguna se está
 * recortando, la lista se pone al día sola.
 */
defineProps<{
  /** Lo que se dice cuando aún no hay ninguna: cómo se consiguen desde esta cuenta. */
  emptyHint: string;
}>();

const highlights = shallowRef<HighlightDto[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const actionError = ref<string | null>(null);

let latest = 0;
async function load(silent = false) {
  const mine = ++latest;
  if (!silent) error.value = null;
  try {
    const list = await api.highlights.mine(silent);
    if (mine === latest) highlights.value = list;
  } catch (e) {
    if (!silent && mine === latest) error.value = errorMessage(e);
  } finally {
    if (mine === latest) loading.value = false;
  }
}
void load();

// Un recorte tarda unos segundos: mientras haya alguno en cola o preparándose, se pregunta cada poco.
const POLL_MS = 5_000;
const preparing = computed(() => highlights.value.some(isPreparing));
useLivePoll(() => load(true), POLL_MS, preparing);

// --- Filtro por tipo ---
type KindFilter = HighlightKind | 'all';
const kind = ref<KindFilter>('all');
const kindOptions = computed(() => {
  const count = (k: HighlightKind) => highlights.value.filter((h) => h.kind === k).length;
  return [
    { value: 'all' as KindFilter, label: `Todas (${highlights.value.length})` },
    ...highlightKindOrder
      .filter((k) => count(k) > 0 || k === kind.value)
      .map((k) => ({ value: k as KindFilter, label: `${highlightKindLabels[k]} (${count(k)})` })),
  ];
});
const visible = computed(() => (kind.value === 'all' ? highlights.value : highlights.value.filter((h) => h.kind === kind.value)));

function replace(updated: HighlightDto) {
  highlights.value = highlights.value.map((h) => (h.id === updated.id ? updated : h));
}

// --- Ver, editar y mandar ---
const selected = shallowRef<HighlightDto | null>(null);
const playing = ref(false);
const editing = ref(false);
const sending = ref(false);

function open(highlight: HighlightDto, what: 'play' | 'edit' | 'send') {
  selected.value = highlight;
  playing.value = what === 'play';
  editing.value = what === 'edit';
  sending.value = what === 'send';
}

function onEdited(updated: HighlightDto) {
  replace(updated);
  editing.value = false;
}

// --- Quitar ---
const removing = ref<string | null>(null);
async function remove(highlight: HighlightDto) {
  const shared = highlight.canSend ? ' A quien se la mandaste no se le quita la suya.' : '';
  if (!(await confirmDialog({ title: `Quitar «${highlight.title}»`, message: `Deja de estar en tu biblioteca.${shared}`, confirmLabel: 'Quitar', danger: true }))) return;
  removing.value = highlight.id;
  actionError.value = null;
  try {
    await api.highlights.remove(highlight.id);
    highlights.value = highlights.value.filter((h) => h.id !== highlight.id);
  } catch (e) {
    actionError.value = errorMessage(e);
  } finally {
    removing.value = null;
  }
}

const originNote = (h: HighlightDto) => (h.origin === 'Sent' ? `Te la mandó ${h.sentBy}` : h.origin === 'Ojeador' ? 'Del Ojeador' : null);
</script>

<template>
  <div>
    <LoadingState v-if="loading && highlights.length === 0" label="Cargando las jugadas" shape="cards" />
    <Alert v-else-if="error" kind="error">{{ error }}</Alert>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex min-w-0 items-center gap-1 text-sm text-slate-600">
          <span>{{ highlights.length === 1 ? '1 jugada' : `${highlights.length} jugadas` }}</span>
          <InfoTip label="Sobre tus jugadas">
            Son tuyas: siguen aquí aunque dejes el equipo o se borre el vídeo del partido. Cada una es un recorte corto que
            cuenta en el espacio de vídeo del club del equipo; si la quitas y ya no la tiene nadie, deja de ocupar. Por ahora
            solo las ves tú.
          </InfoTip>
        </div>
      </div>

      <ChoiceToggle v-if="highlights.length > 1" v-model="kind" :options="kindOptions" label="Qué jugadas" size="xs" min-item="8.5rem" class="mb-4" />
      <Alert v-if="actionError" kind="error" class="mb-4">{{ actionError }}</Alert>

      <EmptyState v-if="highlights.length === 0" icon="film" title="Aún no tienes jugadas">{{ emptyHint }}</EmptyState>

      <ul v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
        <li v-for="h in visible" :key="h.id" class="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <button
            type="button"
            class="group relative block text-left disabled:cursor-default"
            :disabled="h.status !== 'Ready'"
            :aria-label="`Ver «${h.title}»`"
            @click="open(h, 'play')"
          >
            <HighlightPoster :highlight="h">
              <span v-if="h.status === 'Ready'" class="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25" aria-hidden="true">
                <span class="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white opacity-90 transition group-hover:scale-105 group-hover:opacity-100">
                  <Icon icon="play" class="ml-0.5 h-4 w-4" />
                </span>
              </span>
              <span v-else class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 px-4 text-center text-xs font-semibold text-white">
                <span v-if="isPreparing(h)" class="busy-spinner h-5 w-5" aria-hidden="true" />
                <Icon v-else icon="triangle-exclamation" class="h-5 w-5 text-warning" />
                {{ highlightStatusLabels[h.status] }}
              </span>
              <span class="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-figures text-2xs font-semibold tabular-nums text-white">
                {{ formatClipLength(h.durationSeconds) }}
              </span>
            </HighlightPoster>
          </button>

          <div class="flex min-w-0 flex-1 flex-col p-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <Badge tone="blue"><Icon :icon="highlightKindIcons[h.kind]" class="mr-1 h-3 w-3" />{{ highlightKindLabels[h.kind] }}</Badge>
              <Badge v-if="originNote(h)" tone="slate">{{ originNote(h) }}</Badge>
            </div>
            <p class="mt-2 break-words font-semibold text-slate-900">{{ h.title }}</p>
            <p class="mt-0.5 break-words text-xs text-slate-500">
              {{ h.matchTitle }}<template v-if="h.kickoffAt"> · {{ formatKickoff(h.kickoffAt) }}</template>
            </p>
            <p v-if="h.players.length" class="mt-1 break-words text-xs text-slate-600">
              <Icon icon="user" class="mr-1 h-2.5 w-2.5 text-slate-400" />{{ h.players.map((p) => p.name).join(', ') }}
            </p>

            <div class="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
              <button type="button" class="btn-secondary btn-sm py-1" :disabled="h.status !== 'Ready'" @click="open(h, 'play')">
                <Icon icon="play" class="mr-1.5 h-2.5 w-2.5" />Ver
              </button>
              <button type="button" class="btn-ghost btn-sm py-1" @click="open(h, 'edit')">
                <Icon icon="pen" class="mr-1.5 h-2.5 w-2.5" />Editar
              </button>
              <button v-if="h.canSend && h.status !== 'Failed'" type="button" class="btn-ghost btn-sm py-1" @click="open(h, 'send')">
                <Icon icon="paper-plane" class="mr-1.5 h-2.5 w-2.5" />Mandar
              </button>
              <button type="button" class="btn-ghost-danger btn-sm ml-auto py-1" v-busy="removing === h.id" :disabled="removing === h.id" :aria-label="`Quitar «${h.title}»`" title="Quitar de tu biblioteca" @click="remove(h)">
                <Icon icon="trash" class="h-2.5 w-2.5" />
              </button>
            </div>
          </div>
        </li>
      </ul>
      <p v-if="highlights.length > 0 && visible.length === 0" class="text-sm text-slate-500">No tienes jugadas de ese tipo.</p>
    </template>

    <HighlightPlayerModal v-if="selected" :open="playing" :highlight="selected" @close="playing = false" />
    <HighlightEditModal v-if="selected" :open="editing" :highlight="selected" @saved="onEdited" @close="editing = false" />
    <HighlightSendModal v-if="selected" :open="sending" :highlight="selected" @close="sending = false" />
  </div>
</template>
