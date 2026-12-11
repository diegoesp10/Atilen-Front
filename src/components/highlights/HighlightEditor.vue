<script setup lang="ts">
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import ClipRangeFields from '@/components/highlights/ClipRangeFields.vue';
import HighlightQuotaAlert from '@/components/highlights/HighlightQuotaAlert.vue';
import { highlightKindOptions, highlightQuotaView, type HighlightDraft, type HighlightPlayerControls } from '@/components/highlights/highlights';
import { useClipRange } from '@/composables/useClipRange';
import { useAuthStore } from '@/stores/auth';
import type { HighlightDto, HighlightEditorDto, HighlightKind } from '@/types/highlights';

/**
 * Guardar una jugada del vídeo del partido en la biblioteca propia: se marcan el inicio y el final mientras se ve (o se
 * escriben), se le pone título, tipo y, el cuerpo técnico, protagonistas, a los que puede mandársela a la vez. Solo sale
 * a quien puede guardarlas (el cuerpo técnico vigente y los jugadores en activo de la plantilla del vídeo): lo dice la API.
 */
const props = defineProps<{
  videoId: string;
  /** Duración del vídeo en segundos, si se sabe: el final no puede pasarse. */
  durationSeconds?: number | null;
  player: HighlightPlayerControls | null;
  /** Viene de una acción del Ojeador (se guarda con ese origen) y empieza con su tramo. */
  draft?: HighlightDraft | null;
}>();
const emit = defineEmits<{ saved: [highlight: HighlightDto] }>();

const auth = useAuthStore();
const library = computed(() => (auth.isCoach ? { name: 'agenda-highlights' } : { name: 'my-highlights' }));

const editor = shallowRef<HighlightEditorDto | null>(null);
const loadError = ref<string | null>(null);

let request = 0;
async function loadEditor(videoId: string, fresh: boolean) {
  const mine = ++request;
  if (fresh) {
    editor.value = null;
    loadError.value = null;
  }
  try {
    const loaded = await api.highlights.editor(videoId);
    if (mine === request) editor.value = loaded;
  } catch (e) {
    // Al ponerlo al día tras guardar, un fallo deja lo que había.
    if (mine === request && fresh) loadError.value = errorMessage(e);
  }
}
watch(() => props.videoId, (videoId) => void loadEditor(videoId, true), { immediate: true });

const range = useClipRange({ player: () => props.player, durationSeconds: () => props.durationSeconds, bounds: editor });
const form = reactive({
  title: '',
  kind: 'Goal' as HighlightKind,
  players: [] as string[],
  send: false,
});
// La última guardada, para decir que está y llevar a la biblioteca.
const saved = shallowRef<HighlightDto | null>(null);

const fromOjeador = computed(() => !!props.draft);
watch(() => props.draft, (draft) => {
  if (!draft) return;
  range.set(draft.start, draft.end);
  if (draft.title) form.title = draft.title.slice(0, 100);
  if (draft.kind) form.kind = draft.kind;
  saved.value = null;
}, { immediate: true });

// --- Protagonistas (solo el cuerpo técnico; al jugador se le pone él) ---
const MAX_PLAYERS = 11;
const choosing = computed(() => !!editor.value?.canChoosePlayers);
function togglePlayer(id: string) {
  const at = form.players.indexOf(id);
  if (at >= 0) form.players.splice(at, 1);
  else if (form.players.length < MAX_PLAYERS) form.players.push(id);
}
const linkedChosen = computed(() =>
  (editor.value?.players ?? []).filter((p) => form.players.includes(p.squadPlayerId) && p.hasAccount).length);
watch(linkedChosen, (count) => { if (count === 0) form.send = false; });

// --- Guardar ---
const saving = ref(false);
const saveError = ref<string | null>(null);
// Cuántas tiene y cuántas le cubre el club del vídeo: el mismo cálculo que la biblioteca.
const room = computed(() => (editor.value ? highlightQuotaView(editor.value.quota, auth.isCoach) : null));
const canSave = computed(() =>
  !!editor.value?.canCreate && editor.value.quota.canSave && range.ready && form.title.trim().length > 0);

async function save() {
  const e = editor.value;
  if (!e || !canSave.value || range.start == null || range.end == null) return;
  saving.value = true;
  saveError.value = null;
  saved.value = null;
  try {
    const highlight = await api.highlights.create(props.videoId, {
      startSeconds: range.start,
      endSeconds: range.end,
      title: form.title.trim(),
      kind: form.kind,
      origin: fromOjeador.value ? 'Ojeador' : 'Manual',
      playerIds: choosing.value ? form.players : [],
      sendToPlayers: choosing.value && form.send,
    });
    saved.value = highlight;
    // El cupo cambia (quién la cubre lo decide la API): se pone al día sin esperar.
    void loadEditor(props.videoId, false);
    // Lista para la siguiente: el tramo y los protagonistas se quedan (a veces se guarda lo mismo con otro título).
    form.title = '';
    form.send = false;
    emit('saved', highlight);
  } catch (err) {
    saveError.value = errorMessage(err);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section v-if="editor?.canCreate" class="rounded-xl border border-line bg-surface p-3 sm:p-4" aria-label="Guardar una jugada destacada">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div class="flex min-w-0 items-center gap-1">
        <h3 class="font-semibold text-slate-900"><Icon icon="scissors" class="mr-1.5 h-3.5 w-3.5 text-brand-500" />Guardar como jugada</h3>
        <InfoTip label="Cómo se guarda una jugada">
          Marca el inicio y el final mientras ves el vídeo (o escríbelos: minuto y segundo del vídeo, no del partido). Una
          jugada dura de {{ editor.minSeconds }} a {{ editor.maxSeconds }} segundos. Se recorta en su propio archivo en unos
          segundos y sigue en tu biblioteca aunque se borre el vídeo o dejes el equipo.
          <template v-if="editor.quota.clubIncluded !== null">
            Tu club te cubre {{ editor.quota.clubIncluded }} a la vez (si quitas una, recuperas su sitio); con tu licencia de jugador
            guardas hasta {{ editor.quota.max }}.
          </template>
          <template v-else> Te las cubre el club y cuentan en su espacio de vídeo.</template>
          <template v-if="editor.canChoosePlayers"> Si eliges protagonistas con cuenta, puedes mandársela a la vez: les llega a «Mis jugadas».</template>
        </InfoTip>
      </div>
      <RouterLink :to="library" class="tap-target text-xs font-medium text-accent-400 hover:underline">
        Tu biblioteca · <span class="font-figures tabular-nums">{{ room?.used }}</span><template v-if="room?.limit != null"> de {{ room.limit }}</template>
      </RouterLink>
    </div>

    <HighlightQuotaAlert v-if="room?.blocked" :blocked="room.blocked" class="mt-3" />

    <ClipRangeFields v-model:start-text="range.startText" v-model:end-text="range.endText" :range="range" id-prefix="highlight" class="mt-3" />

    <div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
      <div class="min-w-0">
        <label class="label" for="highlight-title">Título</label>
        <input id="highlight-title" v-model="form.title" class="input" maxlength="100" placeholder="Golazo de falta, paradón en el 90…" autocomplete="off" />
      </div>
      <div class="min-w-0">
        <label class="label" for="highlight-kind">Tipo</label>
        <SearchSelect id="highlight-kind" :model-value="form.kind" :options="highlightKindOptions" @update:model-value="(value) => (form.kind = value as HighlightKind)" />
      </div>
    </div>

    <fieldset v-if="choosing && editor.players.length" class="mt-3 min-w-0">
      <legend class="label">Protagonistas <span class="font-normal text-slate-500">(hasta {{ MAX_PLAYERS }})</span></legend>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="p in editor.players"
          :key="p.squadPlayerId"
          type="button"
          class="rounded-full border px-3 py-1 text-xs transition-colors"
          :class="form.players.includes(p.squadPlayerId) ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600 hover:border-brand-400/60'"
          :aria-pressed="form.players.includes(p.squadPlayerId)"
          :disabled="!form.players.includes(p.squadPlayerId) && form.players.length >= MAX_PLAYERS"
          @click="togglePlayer(p.squadPlayerId)"
        >{{ p.name }}</button>
      </div>
      <label v-if="linkedChosen > 0" class="mt-2 flex items-center gap-2 text-sm text-slate-700">
        <input v-model="form.send" type="checkbox" class="h-4 w-4 accent-brand-500" />
        Mandársela también {{ linkedChosen === 1 ? 'al protagonista con cuenta' : `a los ${linkedChosen} protagonistas con cuenta` }}
      </label>
    </fieldset>

    <Alert v-if="saveError" kind="error" class="mt-3">{{ saveError }}</Alert>
    <Alert v-if="saved" kind="success" class="mt-3">
      «{{ saved.title }}» está en tu biblioteca. Se está preparando: en unos segundos podrás verla.
      <RouterLink :to="library" class="font-medium underline">Ver mis jugadas</RouterLink>
    </Alert>

    <div class="mt-3 flex justify-end">
      <button v-busy="saving" type="button" class="btn-primary btn-sm" :disabled="!canSave || saving" @click="save">
        <Icon icon="star" class="mr-1.5 h-3 w-3" />Guardar la jugada
      </button>
    </div>
  </section>
  <Alert v-else-if="loadError && !editor" kind="error">No se puede preparar el editor de jugadas: {{ loadError }}</Alert>
</template>
