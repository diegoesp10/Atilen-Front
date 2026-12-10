<script setup lang="ts">
import { computed, defineAsyncComponent, reactive, ref, shallowRef, watch } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import RefereeClipDrafts from '@/components/referees/RefereeClipDrafts.vue';
import StarInput from '@/components/referees/StarInput.vue';
import StarRating from '@/components/referees/StarRating.vue';
import TeamRatingItem from '@/components/referees/TeamRatingItem.vue';
import { isRefereeClipPreparing, refereeClipLimits, type RefereeClipDraft } from '@/components/referees/refereeClips';
import { confirmDialog } from '@/composables/useConfirm';
import { useLivePoll } from '@/composables/useLivePoll';
import { useAuthStore } from '@/stores/auth';
import type { MatchOfficialDto, MatchOfficialsDto } from '@/types/api';
import { formatScore, officialRoleLabels } from '@/utils/format';

/**
 * Equipo arbitral de un partido con las notas de los dos equipos: cuánto, por qué y quién las puso. Lo ve cualquiera,
 * con cuenta o sin ella. El club o el cuerpo técnico de uno de los dos equipos (con licencia) puntúa a cada uno una sola
 * vez, de 0 a 10 y con un comentario opcional, y lo confirma dos veces antes de guardarlo: la nota es definitiva.
 * También puede no votar («No votado»), a uno o a todos los que falten: queda quién lo decidió y no cuenta en las medias.
 * A la nota puede adjuntar jugadas del vídeo del partido que subió su equipo (aciertos o errores del árbitro), que se
 * recortan al guardarla y se ven en público con ella; quien la puso puede añadirle más después (el vídeo suele subirse
 * días más tarde), hasta 5 entre todas. Mientras se preparan, el panel pregunta cada poco.
 */
const props = defineProps<{ matchId: string }>();
const auth = useAuthStore();

const data = shallowRef<MatchOfficialsDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const saving = ref<string | null>(null);
// Lo último que se guardó, para decirlo bajo su árbitro: la nota o las jugadas añadidas, y cuántas se están preparando.
const saved = ref<{ refereeId: string; kind: 'rating' | 'clips'; clips: number } | null>(null);
const savedMessage = ({ kind, clips }: { kind: 'rating' | 'clips'; clips: number }) => {
  if (kind === 'clips') return `${clips === 1 ? 'Jugada añadida' : 'Jugadas añadidas'} a tu nota: en unos segundos se podrán ver.`;
  const preparing = clips ? ` ${clips === 1 ? 'La jugada se está preparando' : 'Las jugadas se están preparando'}: en unos segundos se podrán ver.` : '';
  return `Nota guardada. Ya es definitiva y pública.${preparing}`;
};
const drafts = reactive<Record<string, { score: number | null; comment: string; clips: RefereeClipDraft[] }>>({});
// Por qué no se puede publicar el comentario de cada uno (palabras prohibidas), para mostrarlo bajo su casilla.
const commentErrors = reactive<Record<string, string>>({});
// Por qué no se pueden guardar sus jugadas (sin espacio de vídeo, otro vídeo…), para mostrarlo bajo la lista.
const clipErrors = reactive<Record<string, string>>({});

function fill(dto: MatchOfficialsDto) {
  data.value = dto;
  for (const official of dto.officials) drafts[official.refereeId] ??= { score: null, comment: '', clips: [] };
}

async function load() {
  loading.value = true;
  try {
    fill(await api.referees.matchOfficials(props.matchId));
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
watch(() => props.matchId, () => {
  error.value = null;
  void load();
}, { immediate: true });

// Mientras se recorta alguna jugada ya guardada, se pregunta cada poco hasta que se pueda ver (sin caché ni barra de carga).
const preparing = computed(() =>
  (data.value?.officials ?? []).some((o) => o.teamRatings.some((r) => r.clips.some(isRefereeClipPreparing))));
useLivePoll(async () => { fill(await api.referees.matchOfficials(props.matchId, true)); }, 8000, preparing);

const teams = computed(() => (data.value ? [data.value.homeTeam, data.value.awayTeam] : []));
const ratingOf = (official: MatchOfficialDto, teamId: string) => official.teamRatings.find((r) => r.teamId === teamId);
const canRate = (official: MatchOfficialDto) => !!data.value?.canRate && official.myScore === null && !official.myNoVote;
const open = computed(() => (data.value?.officials ?? []).filter(canRate));
// Con la nota ya puesta, quien la puso puede añadirle jugadas mientras quepan.
const canAddClips = (official: MatchOfficialDto) => !canRate(official) && official.myClipsLeft > 0;

// --- Jugadas adjuntas a la nota (aún sin guardar) ---
const RefereeClipCutModal = defineAsyncComponent(() => import('@/components/referees/RefereeClipCutModal.vue'));
const cutFor = shallowRef<MatchOfficialDto | null>(null);
// Al poner la nota caben 5; a la nota ya puesta, las que le quedan.
const clipLimit = (official: MatchOfficialDto) => (canRate(official) ? refereeClipLimits.perRating : official.myClipsLeft);
function addClip(draft: RefereeClipDraft) {
  const official = cutFor.value;
  const target = official && drafts[official.refereeId];
  if (!official || !target || target.clips.length >= clipLimit(official)) return;
  target.clips.push(draft);
  delete clipErrors[official.refereeId];
}
function removeClip(official: MatchOfficialDto, key: string) {
  const target = drafts[official.refereeId];
  if (target) target.clips = target.clips.filter((c) => c.key !== key);
  delete clipErrors[official.refereeId];
}
const clipCount = (n: number) => (n === 1 ? 'una jugada' : `${n} jugadas`);
// Los errores de las jugadas (recorte, vídeo, espacio del equipo) se enseñan junto a ellas; el resto, arriba.
const isClipError = (e: unknown) =>
  e instanceof ApiError && !!e.code && ['referee.clip', 'referee.too_many_clips', 'highlight.', 'video.'].some((prefix) => e.code!.startsWith(prefix));

// Un guardado con jugadas que falla: el aviso va junto al comentario o a las jugadas si es suyo; el resto, arriba (y se
// vuelve a cargar por si la nota cambió entretanto).
async function savingFailed(official: MatchOfficialDto, e: unknown) {
  const fields = e instanceof ApiError ? e.fieldErrors : {};
  const field = fields.comment?.[0];
  const clipField = Object.entries(fields).find(([key]) => key.startsWith('clips'))?.[1][0];
  if (field) commentErrors[official.refereeId] = field;
  else if (clipField) clipErrors[official.refereeId] = clipField;
  else if (isClipError(e)) clipErrors[official.refereeId] = errorMessage(e);
  else {
    error.value = errorMessage(e);
    await load();
  }
}

// «No votado» a uno o a todos los que quedan: definitivo, así que se confirma.
async function noVote(official: MatchOfficialDto | null) {
  if (!data.value) return;
  const team = data.value.raterTeamName ?? 'tu equipo';
  const who = official ? official.name : open.value.length === 1 ? open.value[0]!.name : `los ${open.value.length} que faltan del equipo arbitral`;
  // «No votado» va sin jugadas: las que se hubieran preparado no se guardan, y se avisa.
  const dropped = (official ? [official] : open.value).reduce((total, o) => total + (drafts[o.refereeId]?.clips.length ?? 0), 0);
  const ok = await confirmDialog({
    title: `¿No votar a ${who}?`,
    message: `Quedará como «No votado» de ${team}, a nombre de ${voter.value}: sin nota ni comentario y sin contar en su media.${dropped ? ` ${dropped === 1 ? 'La jugada que habías adjuntado no se guarda' : `Las ${dropped} jugadas que habías adjuntado no se guardan`}.` : ''} Es definitivo: después no se podrá puntuar.`,
    confirmLabel: 'Sí, no votar',
    cancelLabel: 'Volver',
  });
  if (!ok) return;
  saving.value = official?.refereeId ?? 'all';
  saved.value = null;
  error.value = null;
  try {
    fill(official
      ? await api.referees.rate(props.matchId, official.refereeId, { score: null, comment: null, teamId: data.value.raterTeamId, confirmed: true, noVote: true })
      : await api.referees.noVote(props.matchId, data.value.raterTeamId));
  } catch (e) {
    error.value = errorMessage(e);
    await load();
  } finally {
    saving.value = null;
  }
}
const voter = computed(() => auth.account?.club?.name ?? auth.account?.coach?.displayName ?? 'tu cuenta');

async function save(official: MatchOfficialDto) {
  const draft = drafts[official.refereeId];
  if (!draft || draft.score === null || !data.value) return;
  const score = draft.score;
  const comment = draft.comment.trim();
  const clips = draft.clips;
  const team = data.value.raterTeamName ?? 'tu equipo';

  // Antes de pedir las dos confirmaciones: si el comentario lleva palabras prohibidas no se podría guardar.
  delete commentErrors[official.refereeId];
  if (comment) {
    try {
      const check = await api.referees.checkComment(comment);
      if (!check.allowed) {
        commentErrors[official.refereeId] = check.message ?? 'No se permiten palabras malsonantes ni insultos.';
        return;
      }
    } catch {
      // Si la comprobación falla, el guardado vuelve a mirarlo.
    }
  }
  const role = officialRoleLabels[official.role].toLowerCase();
  const withClips = clips.length ? ` Lleva ${clipCount(clips.length)} del vídeo del partido.` : '';

  const first = await confirmDialog({
    title: `¿Un ${score} a ${official.name}?`,
    message: (comment
      ? `Es la nota de ${team} a su actuación como ${role}, con este comentario: «${comment}».`
      : `Es la nota de ${team} a su actuación como ${role}, sin comentario. Si quieres explicar por qué, escríbelo antes de guardarla.`) + withClips,
    confirmLabel: 'Continuar',
    cancelLabel: 'Revisarla',
  });
  if (!first) return;
  const second = await confirmDialog({
    title: '¿Seguro? La nota es definitiva',
    message: clips.length
      ? `Una vez guardada no se puede cambiar ni borrar. Será pública, a nombre de ${voter.value}, con ${clips.length === 1 ? 'la jugada' : `las ${clips.length} jugadas`}: lo verá cualquiera, también sin cuenta.`
      : `Una vez guardada no se puede cambiar ni borrar. Será pública, a nombre de ${voter.value}, y la verá cualquiera, también sin cuenta.`,
    confirmLabel: `Sí, guardar el ${score}`,
    cancelLabel: 'No, volver',
  });
  if (!second) return;

  saving.value = official.refereeId;
  saved.value = null;
  error.value = null;
  delete clipErrors[official.refereeId];
  try {
    fill(await api.referees.rate(props.matchId, official.refereeId, {
      score,
      comment: comment || null,
      teamId: data.value.raterTeamId,
      confirmed: true,
      clips: clips.map((c) => c.request),
    }));
    draft.clips = [];
    saved.value = { refereeId: official.refereeId, kind: 'rating', clips: clips.length };
  } catch (e) {
    await savingFailed(official, e);
  } finally {
    saving.value = null;
  }
}

// Añadir jugadas a la nota ya puesta: definitivas y públicas como ella, así que se confirma una vez.
async function saveClips(official: MatchOfficialDto) {
  const draft = drafts[official.refereeId];
  if (!draft?.clips.length || !data.value) return;
  const clips = draft.clips;
  const ok = await confirmDialog({
    title: `¿Añadir ${clipCount(clips.length)} a tu nota a ${official.name}?`,
    message: `Se suman a la nota de ${data.value.raterTeamName ?? 'tu equipo'} (un ${official.myScore}) y, como ella, son definitivas: no se pueden quitar ni cambiar. Serán públicas, a nombre de ${voter.value}, y las verá cualquiera, también sin cuenta.`,
    confirmLabel: clips.length === 1 ? 'Sí, añadirla' : 'Sí, añadirlas',
    cancelLabel: 'No, volver',
  });
  if (!ok) return;

  saving.value = official.refereeId;
  saved.value = null;
  error.value = null;
  delete clipErrors[official.refereeId];
  try {
    fill(await api.referees.attachClips(props.matchId, official.refereeId, {
      clips: clips.map((c) => c.request),
      teamId: data.value.raterTeamId,
      confirmed: true,
    }));
    draft.clips = [];
    saved.value = { refereeId: official.refereeId, kind: 'clips', clips: clips.length };
  } catch (e) {
    await savingFailed(official, e);
  } finally {
    saving.value = null;
  }
}
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="font-semibold text-slate-900">Notas al equipo arbitral</h2>
        <p class="mt-1 max-w-2xl text-xs text-slate-500">
          Cada equipo puntúa de 0 a 10 al árbitro, a los asistentes y al cuarto árbitro, una sola vez y con un comentario si quiere explicar la nota.
          Las notas son públicas y definitivas, con quién las puso.
          También se puede no votar: queda «No votado», con quién lo decidió, y no cuenta en las medias.
          <template v-if="data?.canRate && data.raterTeamName"> Puntúas en nombre de <strong class="text-slate-700">{{ data.raterTeamName }}</strong>.</template>
        </p>
      </div>
      <button
        v-if="open.length > 1"
        v-busy="saving === 'all'"
        type="button"
        class="btn-secondary btn-sm py-1.5"
        :disabled="saving !== null"
        @click="noVote(null)"
      ><Icon icon="ban" class="mr-1.5 h-3 w-3" />No votar a nadie ({{ open.length }})</button>
      <RouterLink :to="{ name: 'referees', query: data?.categoryKey ? { categoria: data.categoryKey } : {} }" class="btn-ghost btn-sm py-1.5">
        <Icon icon="flag" class="h-3.5 w-3.5" />{{ data?.category ? `Árbitros de ${data.category}` : 'Todos los árbitros' }}
      </RouterLink>
    </div>

    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
    <LoadingState v-if="loading && !data" label="Cargando el equipo arbitral" shape="lines" class="mt-3" />

    <template v-else-if="data">
      <p v-if="data.officials.length === 0" class="mt-4 text-sm text-slate-500">
        Todavía no tenemos el equipo arbitral de este partido: sale del acta de la federación o de futbolasturiano.es cuando lo publican.
      </p>
      <Alert v-else-if="data.raterTeamId && !data.played" kind="info" class="mt-4">Se puntúa cuando el partido se haya jugado.</Alert>
      <Alert v-else-if="data.needsLicense" kind="info" class="mt-4">Con la licencia vigente de tu club podrás puntuar al equipo arbitral de tus partidos.</Alert>

      <ul v-if="data.officials.length" class="mt-4 space-y-3">
        <li v-for="official in data.officials" :key="official.refereeId" class="rounded-xl border border-line p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ officialRoleLabels[official.role] }}</p>
              <RouterLink :to="{ name: 'referee', params: { refereeId: official.refereeId } }" class="font-semibold text-slate-900 hover:text-accent-400">{{ official.name }}</RouterLink>
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <StarRating :score="official.average" size="sm" />
              <span>
                <strong class="text-slate-700">{{ formatScore(official.average) }}</strong> ·
                {{ official.ratings === 1 ? '1 nota' : `${official.ratings} notas` }} {{ official.role === 'Referee' ? 'como principal' : 'como asistente' }}
              </span>
            </div>
          </div>

          <div v-if="data.played" class="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <template v-for="team in teams" :key="team.id">
              <TeamRatingItem v-if="ratingOf(official, team.id)" :rating="ratingOf(official, team.id)!" />
              <p v-else class="rounded-xl border border-dashed border-line p-3 text-xs text-slate-500">
                <strong class="text-slate-600">{{ team.name }}</strong> todavía no ha contestado: ni nota ni «No votado».
              </p>
            </template>
          </div>

          <div v-if="canRate(official) && drafts[official.refereeId]" class="mt-3 space-y-2 border-t border-line pt-3">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Tu nota en nombre de {{ data.raterTeamName }}</p>
            <StarInput v-model="drafts[official.refereeId]!.score" :disabled="saving === official.refereeId" :label="`Nota de 0 a 10 para ${official.name}`" />
            <textarea
              v-model="drafts[official.refereeId]!.comment"
              rows="2"
              maxlength="1000"
              class="input w-full text-sm"
              placeholder="Por qué esta nota: decisiones, criterio, colocación… (opcional)"
              :aria-label="`Comentario sobre ${official.name}`"
              :aria-describedby="`comment-rules-${official.refereeId}`"
              :aria-invalid="!!commentErrors[official.refereeId]"
              :class="commentErrors[official.refereeId] ? 'border-danger' : ''"
              @input="delete commentErrors[official.refereeId]"
            />
            <p v-if="commentErrors[official.refereeId]" class="field-error">{{ commentErrors[official.refereeId] }}</p>
            <p :id="`comment-rules-${official.refereeId}`" class="flex items-start gap-1.5 text-xs text-warning">
              <Icon icon="triangle-exclamation" class="mt-0.5 h-3 w-3 shrink-0" />
              No se permiten palabras malsonantes ni insultos: solo comentarios que dejen claro el trabajo realizado.
            </p>

            <RefereeClipDrafts
              class="pt-1"
              :clips="drafts[official.refereeId]!.clips"
              :limit="clipLimit(official)"
              :referee-name="official.name"
              :disabled="saving !== null"
              :error="clipErrors[official.refereeId]"
              @cut="cutFor = official"
              @remove="removeClip(official, $event)"
            />
            <div class="flex flex-wrap items-center gap-3">
              <button
                v-busy="saving === official.refereeId"
                type="button"
                class="btn-primary btn-sm py-1.5"
                :disabled="saving !== null || drafts[official.refereeId]!.score === null"
                @click="save(official)"
              >Guardar nota</button>
              <button
                type="button"
                class="btn-ghost btn-sm py-1.5"
                :disabled="saving !== null"
                @click="noVote(official)"
              >No votar</button>
              <span class="text-xs text-slate-500">Se pide confirmarla dos veces: después no se puede cambiar.</span>
            </div>
          </div>
          <div v-else-if="canAddClips(official) && drafts[official.refereeId]" class="mt-3 space-y-2 border-t border-line pt-3">
            <RefereeClipDrafts
              title="Añadir jugadas a tu nota"
              :clips="drafts[official.refereeId]!.clips"
              :limit="clipLimit(official)"
              :referee-name="official.name"
              :disabled="saving !== null"
              :error="clipErrors[official.refereeId]"
              @cut="cutFor = official"
              @remove="removeClip(official, $event)"
            />
            <div v-if="drafts[official.refereeId]!.clips.length" class="flex flex-wrap items-center gap-3">
              <button
                v-busy="saving === official.refereeId"
                type="button"
                class="btn-primary btn-sm py-1.5"
                :disabled="saving !== null"
                @click="saveClips(official)"
              >{{ drafts[official.refereeId]!.clips.length === 1 ? 'Guardar la jugada' : 'Guardar las jugadas' }}</button>
              <span class="text-xs text-slate-500">Se pide confirmarlas: después no se pueden quitar.</span>
            </div>
          </div>
          <p v-if="saved?.refereeId === official.refereeId" class="mt-3 text-xs font-medium text-success" role="status">{{ savedMessage(saved) }}</p>
        </li>
      </ul>
    </template>

    <RefereeClipCutModal
      v-if="cutFor && data?.raterTeamId"
      :open="!!cutFor"
      :match-id="matchId"
      :team-id="data.raterTeamId"
      :referee-name="cutFor.name"
      @add="addClip"
      @close="cutFor = null"
    />
  </section>
</template>
