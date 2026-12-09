<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import Modal from '@/components/ui/Modal.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { InjuryDto, InjuryRequest, InjuryType } from '@/types/api';
import { formatDate, toDateKey } from '@/utils/format';
import { gradeOptions, mechanismOptions } from '@/utils/injuryAnatomy';
import BodySiteFields from './injury-form/BodySiteFields.vue';
import InjuryDateFields from './injury-form/InjuryDateFields.vue';
import OccasionField from './injury-form/OccasionField.vue';
import {
  addDays,
  averageDaysOf,
  BUSY_TITLE,
  daysLabel,
  editsTarget,
  emptyFields,
  formBlockedOf,
  formTitle,
  occasionFields,
  playerOptionsOf,
  startingFields,
  startingOccasion,
  typeOptionsOf,
  type InjuryFormFields,
  type InjuryFormMode,
  type InjuryFormPlayer,
  type InjuryFormPreset,
} from './injury-form/injuryForm';
import { useBodyLocation } from './injury-form/useBodyLocation';
import { useInjuryLists } from './injury-form/useInjuryLists';
import { useInjuryOccasion } from './injury-form/useInjuryOccasion';

export type { InjuryFormMode, InjuryFormPlayer, InjuryFormPreset } from './injury-form/injuryForm';

// Lesión nueva, corrección o recaída, con dónde se lesionó: un partido del equipo o un entrenamiento de la plantilla (ya
// empezados) o en otro sitio. Así el partido la enseña como registrada y el entrenamiento, que se lesionó allí. Al elegir
// el sitio de una lesión nueva el parte se pone en su día; se puede mover después, pero nunca a antes.
// Las piezas están en injury-form/: las reglas puras (injuryForm.ts), las listas, dónde fue en el cuerpo y dónde se
// lesionó (use*.ts), y los campos de cada cosa.
const props = defineProps<{
  open: boolean;
  squadId: string;
  mode: InjuryFormMode;
  /** Al corregir, la lesión; en la recaída, la superada de la que viene. */
  target?: InjuryDto | null;
  /** A quién se puede elegir: los que siguen en la plantilla. */
  players: InjuryFormPlayer[];
  /** Los que ya tienen una lesión abierta: no pueden tener dos. */
  injuredPlayerIds?: string[];
  /** Día más temprano del parte: el alta de la lesión de la que es recaída. */
  startMin?: string;
  preset?: InjuryFormPreset | null;
}>();
const emit = defineEmits<{ close: []; saved: [list: InjuryDto[]] }>();

const formId = `injury-form-${useId()}`;
const today = toDateKey(new Date());

const { types, typesLoaded, sites, sitesLoaded, sitesError, occasions, occasionsError, loadLists } = useInjuryLists(() => props.squadId);
const busy = ref(false);
const error = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});

const form = reactive<InjuryFormFields>(emptyFields(today));
// El sitio con el que se abre (el de la lesión o el de la anterior en una recaída): sigue elegible aunque se haya retirado.
const initialSite = ref<string | null>(null);
const proposal = computed(() => props.preset?.proposal ?? null);

const playerOptions = computed(() => playerOptionsOf(props.players, props.injuredPlayerIds, props.target));
const typeOptions = computed(() => typeOptionsOf(types.value, props.target, typesLoaded.value));
const averageDays = computed(() => averageDaysOf(types.value, form.type, props.target));

// Al elegir tipo o cambiar el día del parte se propone la vuelta con la duración media; el técnico puede corregirla.
function proposeReturn() {
  const days = averageDays.value;
  form.expectedReturnOn = days && form.startedOn ? addDays(form.startedOn, days) : '';
}

const { typeDef, asksSite, baseSite, offered, chosenSite, sideSite, asksSide, siteOptions, refineOptions, refineQuestion, locationPreview, fitLocation, chooseSite, locationFields } =
  useBodyLocation(form, { types, sites, sitesLoaded, initialSite });

function chooseType(type: InjuryType | null) {
  form.type = type;
  proposeReturn();
  fitLocation();
}

const { where, occasionId, initialOccasion, lockOccasion, occasionOptions, selectedOccasion, startedMin, startOccasion, chooseWhere, chooseOccasion, useOccasionDay } =
  useInjuryOccasion({
    occasions,
    today,
    mode: () => props.mode,
    startMin: () => props.startMin,
    preset: () => props.preset,
    setStart: (day) => {
      form.startedOn = day;
      proposeReturn();
    },
  });

function start() {
  const t = props.target ?? null;
  const p = props.preset ?? {};
  error.value = null;
  fieldErrors.value = {};
  const occasion = startingOccasion(props.mode, t, p);
  startOccasion(occasion);
  Object.assign(form, startingFields(props.mode, t, p, occasion, today));
  if (!editsTarget(props.mode, t)) proposeReturn();
  initialSite.value = props.mode === 'new' ? null : form.site;
  void loadLists({
    types: (list) => {
      // Una lesión nueva no puede ser de un tipo retirado (la crónica puede proponer uno que ya no se ofrece).
      if (props.mode === 'new' && form.type && !list.some((t) => t.type === form.type && t.active)) form.type = null;
      if (props.mode !== 'edit' && !form.expectedReturnOn) proposeReturn();
    },
    typesFailed: (message) => (error.value = message),
    sites: fitLocation,
  });
}

const title = computed(() => formTitle(props.mode, props.target));
const formBlocked = computed(() =>
  formBlockedOf({
    busy: busy.value,
    mode: props.mode,
    form,
    today,
    startMin: props.startMin,
    asksSite: asksSite.value,
    sitesLoaded: sitesLoaded.value,
    sitesError: sitesError.value,
    chosenSite: chosenSite.value,
    siteKind: typeDef.value?.siteKind,
    asksSide: asksSide.value,
    sideSite: sideSite.value,
    where: where.value,
    selectedOccasion: selectedOccasion.value,
  }),
);

const request = (): InjuryRequest => ({
  squadPlayerId: form.squadPlayerId,
  type: form.type as InjuryType,
  reason: form.reason.trim() || null,
  startedOn: form.startedOn,
  expectedReturnOn: form.expectedReturnOn || null,
  proposalId: props.mode === 'new' ? (proposal.value?.id ?? null) : null,
  ...occasionFields(selectedOccasion.value),
  ...locationFields(),
});

async function save() {
  if (formBlocked.value) return;
  busy.value = true;
  error.value = null;
  fieldErrors.value = {};
  try {
    const t = props.target;
    let list: InjuryDto[];
    if (props.mode === 'edit' && t) list = await api.squads.updateInjury(props.squadId, t.id, request());
    else if (props.mode === 'relapse' && t)
      list = await api.squads.relapseInjury(props.squadId, t.id, {
        startedOn: form.startedOn,
        expectedReturnOn: form.expectedReturnOn || null,
        reason: form.reason.trim() || null,
        ...occasionFields(selectedOccasion.value),
        ...locationFields(),
      });
    else list = await api.squads.recordInjury(props.squadId, request());
    emit('saved', list);
  } catch (e) {
    error.value = errorMessage(e);
    if (e instanceof ApiError) fieldErrors.value = e.fieldErrors;
  } finally {
    busy.value = false;
  }
}

// Al final, con todo lo que usa ya creado.
watch(() => props.open, (open) => open && start(), { immediate: true });
</script>

<template>
  <Modal :open="open" :title="title" size="md" @close="emit('close')">
    <form :id="formId" class="space-y-4" @submit.prevent="save">
      <Alert v-if="error" kind="error">{{ error }}</Alert>
      <p v-if="proposal" class="rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-xs text-warning-strong">
        <Icon icon="newspaper" class="mr-1 h-3 w-3" />
        <template v-if="mode === 'edit'">
          La crónica del J{{ proposal.matchday }} ({{ proposal.homeTeam }} – {{ proposal.awayTeam }}) cuenta que se lesionó. Al guardar, esta lesión queda como la de
          ese partido y la posible lesión, registrada.
        </template>
        <template v-else>
          Relleno con lo que cuenta la crónica del J{{ proposal.matchday }} ({{ proposal.homeTeam }} – {{ proposal.awayTeam }}). Revisa el tipo, dónde fue y la
          vuelta prevista antes de registrarla.
        </template>
      </p>
      <p v-if="mode === 'relapse' && target" class="text-sm text-slate-600">
        Ha vuelto a lesionarse de lo mismo después del alta del {{ formatDate(target.returnedOn ?? target.startedOn) }}. Se registra como lesión nueva, enlazada a la
        anterior, que conserva su alta y los {{ daysLabel(target.daysOut) }} que tardó en recuperarse.
      </p>
      <div v-if="mode !== 'relapse'">
        <label class="label" :for="`${formId}-player`">Jugador</label>
        <SearchSelect
          :id="`${formId}-player`"
          placeholder="Elige al jugador"
          :disabled="mode === 'edit' || !!preset?.lockPlayer"
          :model-value="form.squadPlayerId"
          :options="playerOptions"
          @update:model-value="form.squadPlayerId = ($event as string | null)"
        />
      </div>

      <!-- Dónde se lesionó: así se sabe cuándo fue -->
      <OccasionField
        :form-id="formId"
        :lock-occasion="lockOccasion"
        :initial-occasion="initialOccasion"
        :where="where"
        :occasions="occasions"
        :occasion-id="occasionId"
        :occasion-options="occasionOptions"
        :occasions-error="occasionsError"
        :start-min="startMin"
        @where="chooseWhere"
        @occasion="chooseOccasion"
      />

      <div>
        <label class="label" :for="`${formId}-type`">Tipo de lesión</label>
        <SearchSelect
          :id="`${formId}-type`"
          :placeholder="typesLoaded ? 'Elige el tipo' : 'Cargando…'"
          :disabled="mode === 'relapse'"
          :model-value="form.type"
          :options="typeOptions"
          @update:model-value="chooseType($event as InjuryType | null)"
        />
        <p v-if="averageDays" class="mt-1 text-xs text-slate-500">Duración media orientativa: {{ averageDays }} días. La vuelta prevista se propone con ella; cámbiala si el médico dice otra cosa.</p>
      </div>

      <!-- Dónde fue en el cuerpo: lo que pregunta el tipo (el músculo, el hueso, qué rodilla…) -->
      <BodySiteFields
        v-if="asksSite"
        v-model:side="form.side"
        :form-id="formId"
        :type-def="typeDef"
        :sites-loaded="sitesLoaded"
        :sites-error="sitesError"
        :base-site="baseSite"
        :offered="offered"
        :site-options="siteOptions"
        :site="form.site"
        :asks-side="asksSide"
        :side-site="sideSite"
        :refine-options="refineOptions"
        :refine-question="refineQuestion"
        :location-preview="locationPreview"
        @choose-site="chooseSite"
      />
      <div v-if="typeDef?.graded">
        <p class="label">Grado <span class="font-normal text-slate-400">(si se sabe)</span></p>
        <ChoiceToggle :model-value="form.grade" :options="gradeOptions" label="Grado de la lesión" @update:model-value="form.grade = $event" />
      </div>
      <div v-if="asksSite">
        <p class="label">¿Cómo se produjo? <span class="font-normal text-slate-400">(si se sabe)</span></p>
        <ChoiceToggle :model-value="form.mechanism" :options="mechanismOptions" label="Cómo se produjo la lesión" @update:model-value="form.mechanism = $event" />
      </div>

      <div>
        <label class="label" :for="`${formId}-reason`">Motivo o detalle <span class="font-normal text-slate-400">(opcional)</span></label>
        <input :id="`${formId}-reason`" v-model="form.reason" type="text" maxlength="300" class="input" placeholder="Lo que dijo el médico, cómo fue la jugada…" />
        <p v-if="fieldErrors.reason" class="field-error">{{ fieldErrors.reason[0] }}</p>
      </div>
      <InjuryDateFields
        v-model:started-on="form.startedOn"
        v-model:expected-return-on="form.expectedReturnOn"
        :form-id="formId"
        :today="today"
        :started-min="startedMin"
        :selected-occasion="selectedOccasion"
        :field-errors="fieldErrors"
        @propose="proposeReturn()"
        @use-occasion-day="useOccasionDay"
      />
    </form>
    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <p v-if="formBlocked && formBlocked !== BUSY_TITLE" class="mr-auto text-xs text-slate-500" role="status">{{ formBlocked }}</p>
        <button type="button" class="btn-ghost" @click="emit('close')">Cancelar</button>
        <button type="submit" :form="formId" class="btn-primary" v-busy="busy" :disabled="!!formBlocked" :title="formBlocked">
          {{ mode === 'edit' ? 'Guardar' : mode === 'relapse' ? 'Registrar la recaída' : 'Registrar lesión' }}
        </button>
      </div>
    </template>
  </Modal>
</template>
