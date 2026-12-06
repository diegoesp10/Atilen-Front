<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import HighlightCard from '@/components/highlights/HighlightCard.vue';
import HighlightQuotaAlert from '@/components/highlights/HighlightQuotaAlert.vue';
import { highlightKindLabels, highlightKindOrder, highlightQuotaView, isPreparing } from '@/components/highlights/highlights';
import { confirmDialog } from '@/composables/useConfirm';
import { useLivePoll } from '@/composables/useLivePoll';
import { useAuthStore } from '@/stores/auth';
import type { HighlightDto, HighlightKind, HighlightQuotaDto } from '@/types/highlights';

// Las ventanas (y el reproductor que lleva la de ver) se descargan al abrirlas.
const HighlightPlayerModal = defineAsyncComponent(() => import('@/components/highlights/HighlightPlayerModal.vue'));
const HighlightEditModal = defineAsyncComponent(() => import('@/components/highlights/HighlightEditModal.vue'));
const HighlightSendModal = defineAsyncComponent(() => import('@/components/highlights/HighlightSendModal.vue'));

/**
 * La biblioteca de jugadas de la cuenta (técnico o jugador): las que guardó del vídeo de sus partidos y las que le mandó
 * el cuerpo técnico, con cuántas le cubre su club. Se ven, se renombran, el técnico se las manda a sus jugadores y se
 * quitan. Mientras alguna se está recortando, la lista se pone al día sola.
 */
defineProps<{
  /** Lo que se dice cuando aún no hay ninguna: cómo se consiguen desde esta cuenta. */
  emptyHint: string;
}>();

const auth = useAuthStore();
const highlights = shallowRef<HighlightDto[]>([]);
const quota = shallowRef<HighlightQuotaDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const actionError = ref<string | null>(null);

let latest = 0;
async function load(silent = false) {
  const mine = ++latest;
  if (!silent) error.value = null;
  // El cupo acompaña a la lista, no la sustituye: si no llega, la biblioteca sale igual (con sus jugadas o vacía) sin esa
  // línea, en vez de un error en lugar de las jugadas. Se piden a la vez.
  const room = api.highlights.quota(silent).catch(() => null);
  try {
    const list = await api.highlights.mine(silent);
    const current = await room;
    if (mine === latest) {
      highlights.value = list;
      if (current) quota.value = current;
    }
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

// --- Cupo: cuántas le cubre su club y, al jugador, quién cubre cada una ---
const room = computed(() => (quota.value ? highlightQuotaView(quota.value, auth.isCoach) : null));
function coverNote(h: HighlightDto) {
  if (auth.isCoach) return null;
  if (h.coveredBy) return `Te la cubre el ${h.coveredBy}`;
  return quota.value?.ownLicense ? 'Te la cubre tu licencia' : 'Sin club que la cubra';
}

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
    // Deja sitio: lo que le cubre el club se recalcula (si falla, lo pone al día la próxima carga).
    void api.highlights.quota(true).then((room) => { quota.value = room; }, () => undefined);
  } catch (e) {
    actionError.value = errorMessage(e);
  } finally {
    removing.value = null;
  }
}
</script>

<template>
  <div>
    <LoadingState v-if="loading && highlights.length === 0" label="Cargando las jugadas" shape="cards" />
    <Alert v-else-if="error" kind="error">{{ error }}</Alert>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-sm text-slate-600">
          <template v-if="room?.limit != null">
            <span class="font-figures font-semibold tabular-nums text-slate-900">{{ room.used }} de {{ room.limit }}</span>
            <span>· {{ room.coverage }}</span>
          </template>
          <template v-else>
            <span>{{ highlights.length === 1 ? '1 jugada' : `${highlights.length} jugadas` }}</span>
            <span v-if="room">· {{ room.coverage }}</span>
          </template>
          <InfoTip label="Sobre tus jugadas">
            Son tuyas: siguen aquí aunque dejes el equipo o se borre el vídeo del partido.
            <template v-if="auth.isCoach">
              Te las cubre el club del equipo: cada una es un recorte corto que cuenta en su espacio de vídeo.
            </template>
            <template v-else>
              Tu club te cubre unas cuantas a la vez (si quitas una, recuperas su sitio) y con tu licencia de jugador guardas más.
              Si dejas el club, pasan a tu cuenta: las sigues viendo, pero para guardar otras necesitas tu licencia o un club nuevo.
              Tu club ve las que salen de sus vídeos.
            </template>
            Si quitas una y ya no la tiene nadie, deja de ocupar espacio.
          </InfoTip>
        </div>
      </div>

      <HighlightQuotaAlert v-if="room?.blocked" :blocked="room.blocked" class="mb-4" />

      <ChoiceToggle v-if="highlights.length > 1" v-model="kind" :options="kindOptions" label="Qué jugadas" size="xs" min-item="8.5rem" class="mb-4" />
      <Alert v-if="actionError" kind="error" class="mb-4">{{ actionError }}</Alert>

      <EmptyState v-if="highlights.length === 0" icon="film" title="Aún no tienes jugadas">{{ emptyHint }}</EmptyState>

      <ul v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
        <li v-for="h in visible" :key="h.id" class="flex min-w-0">
          <HighlightCard
            :highlight="h"
            :cover-note="coverNote(h)"
            :removing="removing === h.id"
            class="w-full"
            @play="open(h, 'play')"
            @edit="open(h, 'edit')"
            @send="open(h, 'send')"
            @remove="remove(h)"
          />
        </li>
      </ul>
      <p v-if="highlights.length > 0 && visible.length === 0" class="text-sm text-slate-500">No tienes jugadas de ese tipo.</p>
    </template>

    <HighlightPlayerModal v-if="selected" :open="playing" :highlight="selected" @close="playing = false" />
    <HighlightEditModal v-if="selected" :open="editing" :highlight="selected" @saved="onEdited" @close="editing = false" />
    <HighlightSendModal v-if="selected" :open="sending" :highlight="selected" @close="sending = false" />
  </div>
</template>
