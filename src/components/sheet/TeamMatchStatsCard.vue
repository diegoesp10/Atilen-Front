<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import { teamStatsApi } from '@/api/teamStats';
import Alert from '@/components/ui/Alert.vue';
import type { TeamMatchStatsDto, TeamMatchStatsInput } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import TeamCrest from '@/components/teams/TeamCrest.vue';

/**
 * Datos del equipo en el partido que no trae el acta pública (posesión, córners, saques de banda y de puerta, tiros,
 * fueras de juego, faltas, penaltis y goles a balón parado, con los de penalti aparte). El cuerpo técnico los rellena; el resto de
 * quien ve la plantilla los consulta, y quien tiene el pase del acta los ve sin las notas del partido. Cada valor va bajo el
 * escudo y el nombre de su equipo.
 *
 * Se guardan con la versión que se leyó: si otro técnico los ha guardado mientras tanto, la API no los pisa y aquí se
 * enseñan los datos que difieren para elegir con cuáles se queda.
 */
const props = defineProps<{
  squadId: string;
  matchId: string;
  stats: TeamMatchStatsDto | null | undefined;
  canEdit: boolean;
  teamName: string;
  opponentName: string;
  teamCrestUrl?: string | null;
  opponentCrestUrl?: string | null;
  /** Dentro de otra tarjeta (el acta interna de la página del partido): sin marco propio y con título de apartado. */
  embedded?: boolean;
  /** Sin las notas del partido, que son del cuerpo técnico: con el pase del acta no llegan. */
  hideNotes?: boolean;
}>();

const emit = defineEmits<{ saved: [stats: TeamMatchStatsDto] }>();

type CountKey = Exclude<keyof TeamMatchStatsInput, 'possessionPct' | 'notes' | 'baseVersion'>;
type ValueKey = Exclude<keyof TeamMatchStatsInput, 'baseVersion'>;
// Otro ha guardado los datos mientras tanto (al comprobarlo o, a la vez, en la base).
const CHANGED_MEANWHILE = new Set(['team_stats.changed_meanwhile', 'common.concurrent_change']);

/** Cada fila compara a tu equipo con el rival. */
const rows: { label: string; mine: CountKey; theirs: CountKey; max: number; sub?: boolean }[] = [
  { label: 'Córners', mine: 'cornersFor', theirs: 'cornersAgainst', max: 50 },
  { label: 'Saques de banda', mine: 'throwInsFor', theirs: 'throwInsAgainst', max: 150 },
  { label: 'Saques de puerta', mine: 'goalKicksFor', theirs: 'goalKicksAgainst', max: 100 },
  { label: 'Tiros', mine: 'shotsFor', theirs: 'shotsAgainst', max: 100 },
  { label: 'Tiros a puerta', mine: 'shotsOnTargetFor', theirs: 'shotsOnTargetAgainst', max: 100 },
  { label: 'Fueras de juego', mine: 'offsidesFor', theirs: 'offsidesAgainst', max: 50 },
  { label: 'Faltas cometidas', mine: 'foulsCommitted', theirs: 'foulsReceived', max: 100 },
  { label: 'Penaltis', mine: 'penaltiesFor', theirs: 'penaltiesAgainst', max: 20 },
  { label: 'Goles a balón parado', mine: 'setPieceGoalsFor', theirs: 'setPieceGoalsAgainst', max: 30 },
  { label: 'de ellos, de penalti', mine: 'penaltyGoalsFor', theirs: 'penaltyGoalsAgainst', max: 20, sub: true },
];

const empty = (): Required<Pick<TeamMatchStatsInput, ValueKey>> => ({
  possessionPct: null,
  cornersFor: 0,
  cornersAgainst: 0,
  shotsFor: 0,
  shotsAgainst: 0,
  shotsOnTargetFor: 0,
  shotsOnTargetAgainst: 0,
  offsidesFor: 0,
  offsidesAgainst: 0,
  foulsCommitted: 0,
  foulsReceived: 0,
  setPieceGoalsFor: 0,
  setPieceGoalsAgainst: 0,
  penaltiesFor: 0,
  penaltiesAgainst: 0,
  penaltyGoalsFor: 0,
  penaltyGoalsAgainst: 0,
  throwInsFor: 0,
  throwInsAgainst: 0,
  goalKicksFor: 0,
  goalKicksAgainst: 0,
  notes: null,
});

const valueKeys = Object.keys(empty()) as ValueKey[];
const form = reactive(empty());
const saved = ref<TeamMatchStatsDto | null>(null);
/** La versión de los datos sobre la que se está escribiendo («0», si aún no había). */
const base = ref('0');

const sameAs = (stats: TeamMatchStatsDto | null) => valueKeys.every((k) => (form[k] ?? null) === ((stats ?? empty())[k] ?? null));

function load(stats: TeamMatchStatsDto | null | undefined) {
  saved.value = stats ?? null;
  base.value = stats?.version ?? '0';
  const source = stats ?? empty();
  for (const key of valueKeys) Object.assign(form, { [key]: source[key] ?? null });
}
const dirty = computed(() => !sameAs(saved.value));
// Lo escrito sin guardar no se pierde porque llegue otra copia de lo guardado (al guardar el acta, por ejemplo): si es
// de otra versión y difiere, se elige.
watch(() => props.stats, (stats) => {
  if (dirty.value && !sameAs(stats ?? null)) saved.value = stats ?? null;
  else load(stats);
}, { immediate: true });

const possessionAgainst = computed(() => (form.possessionPct === null ? null : 100 - form.possessionPct));

const labels: Record<ValueKey, string> = {
  possessionPct: 'Posesión (%)',
  notes: 'Notas del partido',
  ...(Object.fromEntries(rows.flatMap((r) => [[r.mine, `${r.label}: ${props.teamName}`], [r.theirs, `${r.label}: ${props.opponentName}`]])) as Record<CountKey, string>),
};
const shown = (value: string | number | null) => (value === null || value === '' ? '—' : String(value));
/** Otro ha guardado otros datos después de que se empezaran a cambiar aquí: lo que difiere, para elegir. */
const conflict = computed(() => {
  if (!props.canEdit || (saved.value?.version ?? '0') === base.value || !dirty.value) return null;
  const theirs = saved.value ?? empty();
  return valueKeys
    .filter((k) => (form[k] ?? null) !== (theirs[k] ?? null))
    .map((k) => ({ key: k, label: labels[k], mine: shown(form[k]), theirs: shown(theirs[k]) }));
});
/** Valen los de aquí: se guardarán encima de los del otro. */
const keepMine = () => { base.value = saved.value?.version ?? '0'; };
/** Valen los que guardó el otro: lo escrito aquí se descarta. */
const takeSaved = () => load(saved.value);

/** Volcados del análisis del vídeo: con qué analizador y si alguien los ha retocado a mano después. */
const fromVideo = computed(() => {
  const s = saved.value;
  if (!s?.videoAnalyzer) return null;
  const retouched = !!s.fromVideoAt && new Date(s.updatedAt).getTime() > new Date(s.fromVideoAt).getTime();
  return { analyzer: s.videoAnalyzer, at: s.fromVideoAt, retouched };
});

const saving = ref(false);
const error = ref<string | null>(null);
const notice = ref(false);

async function save() {
  saving.value = true;
  error.value = null;
  notice.value = false;
  try {
    const result = await teamStatsApi.record(props.squadId, props.matchId, {
      ...form,
      possessionPct: form.possessionPct === null || (form.possessionPct as unknown) === '' ? null : Number(form.possessionPct),
      notes: form.notes?.trim() ? form.notes.trim() : null,
      baseVersion: base.value,
    });
    load(result);
    notice.value = true;
    emit('saved', result);
  } catch (e) {
    if (e instanceof ApiError && e.code && CHANGED_MEANWHILE.has(e.code)) await reloadAfterChange(e);
    else error.value = e instanceof ApiError && Object.keys(e.fieldErrors).length > 0
      ? Object.values(e.fieldErrors).flat().join(' ')
      : errorMessage(e);
  } finally {
    saving.value = false;
  }
}

// Se traen los que guardó el otro: si coinciden con lo de aquí, no hay nada que elegir.
async function reloadAfterChange(failure: ApiError) {
  try {
    const current = (await api.squads.sheet(props.squadId, props.matchId)).teamStats ?? null;
    if (sameAs(current)) load(current);
    else saved.value = current;
    if (current) emit('saved', current);
  } catch {
    error.value = errorMessage(failure);
  }
}
</script>

<template>
  <section :class="embedded ? '' : 'card'">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <component :is="embedded ? 'h3' : 'h2'" class="font-semibold text-slate-900">Datos del equipo</component>
        <p class="text-xs text-slate-500">
          Lo que no trae el acta pública: posesión, córners, saques de banda y de puerta, tiros, fueras de juego, faltas, penaltis y goles a balón parado.
          <template v-if="saved"> Actualizado el {{ formatKickoff(saved.updatedAt) }}.</template>
        </p>
        <p v-if="fromVideo" class="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
          <Icon icon="video" class="mt-0.5 h-3 w-3 shrink-0 text-brand-500" />
          <span>
            <template v-if="fromVideo.retouched">
              Volcados del vídeo<template v-if="fromVideo.at"> el {{ formatKickoff(fromVideo.at) }}</template>, analizado con <strong class="font-semibold text-slate-700">{{ fromVideo.analyzer }}</strong>, y retocados a mano después.
            </template>
            <template v-else>Volcados del vídeo, analizado con <strong class="font-semibold text-slate-700">{{ fromVideo.analyzer }}</strong>.</template>
          </span>
        </p>
      </div>
      <button
        v-if="canEdit"
        v-busy="saving"
        type="button"
        class="btn-primary"
        :disabled="saving || !dirty || !!conflict"
        :title="conflict ? 'Antes elige con qué datos te quedas' : !dirty && !saving ? 'No has cambiado ningún dato' : undefined"
        @click="save"
      >
        {{ saving ? 'Guardando…' : 'Guardar datos del equipo' }}
      </button>
    </div>

    <Alert v-if="error" kind="error" class="mb-3">{{ error }}</Alert>
    <Alert v-if="conflict" kind="warning" class="mb-3">
      <p>
        <strong>Mientras tanto se han guardado otros datos del equipo</strong><template v-if="saved"> (el {{ formatKickoff(saved.updatedAt) }})</template>.
        Elige con cuáles te quedas y vuelve a guardar.
      </p>
      <table class="mt-2 w-full max-w-md text-xs text-slate-700">
        <thead>
          <tr class="text-left text-slate-500">
            <th class="py-1 pr-3 font-medium">Dato</th>
            <th class="py-1 pr-3 font-medium">Lo tuyo</th>
            <th class="py-1 font-medium">Lo guardado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in conflict" :key="item.key" class="border-t border-warning-line/50">
            <td class="py-1 pr-3">{{ item.label }}</td>
            <td class="break-words py-1 pr-3 font-semibold">{{ item.mine }}</td>
            <td class="break-words py-1">{{ item.theirs }}</td>
          </tr>
        </tbody>
      </table>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" class="btn-secondary btn-sm" @click="keepMine">Quedarme con lo mío</button>
        <button type="button" class="btn-ghost btn-sm" @click="takeSaved">Usar lo guardado</button>
      </div>
    </Alert>
    <Alert v-if="notice" kind="success" class="mb-3">Datos del equipo guardados.</Alert>

    <p v-if="!canEdit && !saved" class="text-sm text-slate-500">El cuerpo técnico todavía no ha apuntado los datos del equipo de este partido.</p>

    <template v-else>
      <div class="overflow-x-auto">
        <table class="w-full text-sm" :class="canEdit ? 'sm:min-w-[30rem]' : ''">
          <colgroup>
            <col class="w-[34%]" />
            <col class="w-[33%]" />
            <col class="w-[33%]" />
          </colgroup>
          <thead>
            <tr>
              <th class="px-1 pb-3 text-left sm:px-2" scope="col"><span class="sr-only">Dato</span></th>
              <th class="px-1 pb-3 sm:px-2" scope="col">
                <div class="flex flex-col items-center gap-1.5 text-center">
                  <TeamCrest :src="teamCrestUrl" :name="teamName" size="md" />
                  <span class="max-w-full break-words text-xs font-bold uppercase tracking-wide text-accent-400">{{ teamName }}</span>
                </div>
              </th>
              <th class="px-1 pb-3 sm:px-2" scope="col">
                <div class="flex flex-col items-center gap-1.5 text-center">
                  <TeamCrest :src="opponentCrestUrl" :name="opponentName" size="md" />
                  <span class="max-w-full break-words text-xs font-bold uppercase tracking-wide text-slate-500">{{ opponentName }}</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr>
              <td class="px-1 py-1.5 font-medium text-slate-700 sm:px-2">Posesión (%)</td>
              <td class="px-1 py-1.5 text-center sm:px-2">
                <input
                  v-if="canEdit"
                  v-model.number="form.possessionPct"
                  type="number"
                  min="0"
                  max="100"
                  class="input mx-auto block w-14 px-1 py-1 text-center sm:w-20"
                  placeholder="—"
                  aria-label="Posesión de tu equipo"
                />
                <span v-else class="tabular-nums">{{ form.possessionPct ?? '—' }}</span>
              </td>
              <td class="px-1 py-1.5 text-center tabular-nums text-slate-500 sm:px-2">{{ possessionAgainst ?? '—' }}</td>
            </tr>
            <tr v-for="row in rows" :key="row.mine" :class="row.sub ? 'bg-surface-2/60' : ''">
              <td class="px-1 py-1.5 font-medium sm:px-2" :class="row.sub ? 'pl-3 text-xs text-slate-500 sm:pl-6' : 'text-slate-700'">{{ row.label }}</td>
              <td v-for="key in [row.mine, row.theirs]" :key="key" class="px-1 py-1.5 text-center sm:px-2">
                <input
                  v-if="canEdit"
                  v-model.number="form[key]"
                  type="number"
                  min="0"
                  :max="row.max"
                  class="input mx-auto block w-14 px-1 py-1 text-center sm:w-20"
                  :aria-label="`${row.label}: ${key === row.mine ? teamName : opponentName}`"
                />
                <span v-else class="tabular-nums">{{ form[key] }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-slate-500">
        En «Faltas cometidas», la columna del rival son las faltas que te hicieron (faltas recibidas). Los goles de penalti cuentan también como goles a
        balón parado.
      </p>

      <label v-if="!hideNotes" class="mt-4 block">
        <span class="label">Notas del partido</span>
        <textarea
          v-if="canEdit"
          v-model="form.notes"
          rows="3"
          maxlength="2000"
          class="input mt-1 w-full"
          placeholder="Planteamiento, balón parado, qué funcionó y qué no… (opcional)"
        />
        <p v-else class="mt-1 whitespace-pre-line text-sm text-slate-700">{{ form.notes || '—' }}</p>
      </label>
    </template>
  </section>
</template>
