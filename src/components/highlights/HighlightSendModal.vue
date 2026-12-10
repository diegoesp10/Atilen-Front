<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { HighlightDto, HighlightRecipientDto, HighlightSendResultDto } from '@/types/highlights';
import { positionShortLabels } from '@/utils/format';

/**
 * Mandar una jugada del cuerpo técnico a jugadores de su plantilla: a cada uno con cuenta y sitio le llega su copia en
 * «Mis jugadas» (el mismo recorte, sin ocupar más) y un aviso; cuenta en las que le cubre su club. Salen primero los
 * protagonistas, ya marcados.
 */
const props = defineProps<{ open: boolean; highlight: HighlightDto | null }>();
const emit = defineEmits<{ close: [] }>();

const recipients = shallowRef<HighlightRecipientDto[]>([]);
const chosen = ref<string[]>([]);
const loading = ref(false);
const sending = ref(false);
const error = ref<string | null>(null);
const result = shallowRef<HighlightSendResultDto | null>(null);

const available = (r: HighlightRecipientDto) => r.hasAccount && !r.alreadyHas && r.hasRoom;

let request = 0;
async function load(highlight: HighlightDto) {
  const mine = ++request;
  loading.value = true;
  error.value = null;
  try {
    const { players } = await api.highlights.recipients(highlight.id);
    if (mine !== request) return;
    recipients.value = players;
    chosen.value = players.filter((p) => p.protagonist && available(p)).map((p) => p.squadPlayerId);
  } catch (e) {
    if (mine === request) error.value = errorMessage(e);
  } finally {
    if (mine === request) loading.value = false;
  }
}

watch(() => [props.open, props.highlight?.id] as const, ([open]) => {
  request++;
  recipients.value = [];
  chosen.value = [];
  result.value = null;
  error.value = null;
  if (open && props.highlight) void load(props.highlight);
}, { immediate: true });

const reachable = computed(() => recipients.value.filter(available).length);

function note(r: HighlightRecipientDto) {
  if (!r.hasAccount) return 'Sin cuenta en la app';
  if (r.alreadyHas) return 'Ya la tiene';
  if (!r.hasRoom) return 'Sin sitio para más jugadas';
  return r.protagonist ? 'Protagonista' : null;
}

async function send() {
  const highlight = props.highlight;
  if (!highlight || chosen.value.length === 0) return;
  sending.value = true;
  error.value = null;
  try {
    result.value = await api.highlights.send(highlight.id, chosen.value);
    await load(highlight);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <Modal :open="open" :title="highlight ? `Mandar «${highlight.title}»` : 'Mandar la jugada'" size="md" @close="emit('close')">
    <p class="text-sm text-slate-600">Les llega a «Mis jugadas» con un aviso. Solo a quien tiene cuenta en la app.</p>

    <Alert v-if="result" kind="success" class="mt-3">
      Mandada a {{ result.sent.join(', ') }}.<template v-if="result.skipped.length"> No les llega a {{ result.skipped.join(', ') }} (sin cuenta, ya la tenían o sin sitio).</template>
    </Alert>
    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>

    <LoadingState v-if="loading && recipients.length === 0" label="Cargando los jugadores" shape="list" :count="4" class="mt-3" />
    <ul v-else-if="recipients.length" class="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-line">
      <li v-for="r in recipients" :key="r.squadPlayerId">
        <label class="flex items-center gap-3 px-3 py-2" :class="available(r) ? 'cursor-pointer hover:bg-surface-2' : 'opacity-60'">
          <input v-model="chosen" type="checkbox" class="h-4 w-4 shrink-0 accent-brand-500" :value="r.squadPlayerId" :disabled="!available(r)" />
          <span class="min-w-0 flex-1">
            <span class="block break-words text-sm text-slate-900">{{ r.name }}</span>
            <span v-if="note(r)" class="block text-2xs text-slate-500">{{ note(r) }}</span>
          </span>
          <span v-if="r.position" class="shrink-0 text-xs text-slate-500">{{ positionShortLabels[r.position] }}</span>
        </label>
      </li>
    </ul>
    <p v-else-if="!loading && !error" class="mt-3 text-sm text-slate-500">La plantilla no tiene jugadores en activo.</p>

    <template #footer>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-slate-500">{{ reachable === 1 ? '1 jugador puede recibirla' : `${reachable} jugadores pueden recibirla` }}</span>
        <div class="flex gap-2">
          <button type="button" class="btn-secondary btn-sm" @click="emit('close')">Cerrar</button>
          <button v-busy="sending" type="button" class="btn-primary btn-sm" :disabled="chosen.length === 0 || sending" @click="send">
            <Icon icon="paper-plane" class="mr-1.5 h-3 w-3" />Mandar{{ chosen.length ? ` (${chosen.length})` : '' }}
          </button>
        </div>
      </div>
    </template>
  </Modal>
</template>
