<script setup lang="ts">
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { highlightKindOptions } from '@/components/highlights/highlights';
import type { HighlightDto, HighlightKind, HighlightPlayerDto } from '@/types/highlights';

/**
 * Cambiar el título, el tipo y, en las del cuerpo técnico vigente, los protagonistas de una jugada propia. El tramo no se
 * cambia: para otro tramo, otra jugada desde el vídeo.
 */
const props = defineProps<{ open: boolean; highlight: HighlightDto | null }>();
const emit = defineEmits<{ close: []; saved: [highlight: HighlightDto] }>();

const MAX_PLAYERS = 11;

const form = reactive({ title: '', kind: 'Goal' as HighlightKind, players: [] as string[] });
// Los que se pueden elegir: los jugadores en activo de la plantilla y los que ya lo eran aunque se hayan ido.
const candidates = shallowRef<HighlightPlayerDto[]>([]);
const loadingPlayers = ref(false);
const error = ref<string | null>(null);
const saving = ref(false);

const choosing = computed(() => !!props.highlight?.canSend);

let request = 0;
watch(() => [props.open, props.highlight?.id] as const, async ([open]) => {
  const mine = ++request;
  error.value = null;
  candidates.value = [];
  const highlight = props.highlight;
  if (!open || !highlight) return;
  form.title = highlight.title;
  form.kind = highlight.kind;
  form.players = highlight.players.map((p) => p.squadPlayerId);
  if (!highlight.canSend) return;
  loadingPlayers.value = true;
  try {
    const { players } = await api.highlights.recipients(highlight.id);
    if (mine !== request) return;
    const active = players.map((p) => ({ squadPlayerId: p.squadPlayerId, name: p.name }));
    const gone = highlight.players.filter((p) => !active.some((a) => a.squadPlayerId === p.squadPlayerId));
    candidates.value = [...active, ...gone];
  } catch (e) {
    if (mine === request) error.value = errorMessage(e);
  } finally {
    if (mine === request) loadingPlayers.value = false;
  }
}, { immediate: true });

function toggle(id: string) {
  const at = form.players.indexOf(id);
  if (at >= 0) form.players.splice(at, 1);
  else if (form.players.length < MAX_PLAYERS) form.players.push(id);
}

const canSave = computed(() => form.title.trim().length > 0 && !saving.value && !loadingPlayers.value);

async function save() {
  const highlight = props.highlight;
  if (!highlight || !canSave.value) return;
  saving.value = true;
  error.value = null;
  try {
    const updated = await api.highlights.update(highlight.id, {
      title: form.title.trim(),
      kind: form.kind,
      playerIds: choosing.value && candidates.value.length ? form.players : null,
    });
    emit('saved', updated);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Modal :open="open" title="Editar la jugada" size="md" @close="emit('close')">
    <form id="highlight-edit" class="space-y-3" @submit.prevent="save">
      <div>
        <label class="label" for="highlight-edit-title">Título</label>
        <input id="highlight-edit-title" v-model="form.title" class="input" maxlength="100" autocomplete="off" />
      </div>
      <div>
        <label class="label" for="highlight-edit-kind">Tipo</label>
        <SearchSelect id="highlight-edit-kind" :model-value="form.kind" :options="highlightKindOptions" @update:model-value="(value) => (form.kind = value as HighlightKind)" />
      </div>

      <fieldset v-if="choosing" class="min-w-0">
        <legend class="label">Protagonistas <span class="font-normal text-slate-500">(hasta {{ MAX_PLAYERS }})</span></legend>
        <LoadingState v-if="loadingPlayers" label="Cargando los jugadores" shape="lines" :count="2" />
        <div v-else class="flex flex-wrap gap-1.5">
          <button
            v-for="p in candidates"
            :key="p.squadPlayerId"
            type="button"
            class="rounded-full border px-3 py-1 text-xs transition-colors"
            :class="form.players.includes(p.squadPlayerId) ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600 hover:border-brand-400/60'"
            :aria-pressed="form.players.includes(p.squadPlayerId)"
            :disabled="!form.players.includes(p.squadPlayerId) && form.players.length >= MAX_PLAYERS"
            @click="toggle(p.squadPlayerId)"
          >{{ p.name }}</button>
        </div>
      </fieldset>
      <p v-else-if="highlight?.players.length" class="text-sm text-slate-600">
        <Icon icon="user" class="mr-1.5 h-3 w-3 text-slate-400" />{{ highlight.players.map((p) => p.name).join(', ') }}
      </p>

      <Alert v-if="error" kind="error">{{ error }}</Alert>
    </form>

    <template #footer>
      <div class="flex justify-end gap-2">
        <button type="button" class="btn-secondary btn-sm" @click="emit('close')">Cancelar</button>
        <button v-busy="saving" type="submit" form="highlight-edit" class="btn-primary btn-sm" :disabled="!canSave">Guardar</button>
      </div>
    </template>
  </Modal>
</template>
