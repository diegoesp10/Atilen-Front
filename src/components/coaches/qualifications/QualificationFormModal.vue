<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import Modal from '@/components/ui/Modal.vue';
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { toast } from '@/composables/useToast';
import type { CoachQualificationDto, QualificationKind, QualificationRequest } from '@/types/api';
import { formatBytes } from '@/utils/format';
import { DOCUMENT_ACCEPT, DOCUMENT_TYPES, documentIcon, withoutImageMetadata } from '@/utils/privateFile';
import {
  DETAILS_MAX,
  FIRST_YEAR,
  INSTITUTION_HINTS,
  INSTITUTION_MAX,
  MAX_DOCUMENT_BYTES,
  QUALIFICATION_KINDS,
  TITLE_MAX,
  titleSuggestions,
} from './qualificationOptions';

/**
 * Añadir o cambiar una titulación propia: qué es, dónde y cuándo la hizo, el documento que la acredita y quién la ve.
 * Primero se guarda lo escrito y después el documento, si se ha elegido uno: si este falla, la titulación ya queda
 * guardada y un aviso dice qué ha pasado con el documento.
 */
const props = defineProps<{ open: boolean; qualification: CoachQualificationDto | null; knownIds: readonly string[] }>();
const emit = defineEmits<{ close: []; saved: [qualifications: CoachQualificationDto[]] }>();

type Year = number | '';
const thisYear = new Date().getFullYear();
const empty = () => ({
  kind: 'CoachingLicense' as QualificationKind,
  title: '',
  institution: '',
  startYear: '' as Year,
  endYear: '' as Year,
  inProgress: false,
  details: '',
  isPublic: false,
  showsDocument: false,
});
const form = reactive(empty());
const file = ref<File | null>(null);
const dropDocument = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const tried = ref(false);
const busy = ref(false);
const error = ref<string | null>(null);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    const q = props.qualification;
    Object.assign(
      form,
      q
        ? {
            kind: q.kind,
            title: q.title,
            institution: q.institution ?? '',
            startYear: q.startYear ?? '',
            endYear: q.endYear ?? '',
            inProgress: q.inProgress,
            details: q.details ?? '',
            isPublic: q.isPublic,
            showsDocument: q.showsDocument,
          }
        : empty(),
    );
    clearFile();
    dropDocument.value = false;
    tried.value = false;
    error.value = null;
  },
  { immediate: true },
);

const suggestions = computed(() => titleSuggestions(form.kind, form.title));
const currentDocument = computed(() => (dropDocument.value ? null : (props.qualification?.document ?? null)));
const hasDocument = computed(() => !!file.value || !!currentDocument.value);

// El documento solo se enseña si la titulación es pública y lo tiene: apagado lo uno, se apaga lo otro.
watch([() => form.isPublic, hasDocument], ([isPublic, has]) => {
  if (!isPublic || !has) form.showsDocument = false;
});

const shareHint = computed(() => {
  if (!form.isPublic) return 'Primero haz pública la titulación.';
  if (!hasDocument.value) return 'Sube antes el documento.';
  return form.showsDocument ? 'Quien vea tu perfil podrá abrirlo y descargarlo.' : 'El documento solo lo abres tú.';
});

const yearOutOfRange = (value: Year) => value !== '' && (!Number.isInteger(value) || value < FIRST_YEAR || value > thisYear);
const invalid = computed(() => ({
  title: tried.value && !form.title.trim(),
  startYear: tried.value && yearOutOfRange(form.startYear),
  endYear:
    tried.value &&
    !form.inProgress &&
    (yearOutOfRange(form.endYear) || (form.startYear !== '' && form.endYear !== '' && form.endYear < form.startYear)),
}));

function clearFile() {
  file.value = null;
  if (fileInput.value) fileInput.value.value = '';
}

function pick(event: Event) {
  const chosen = (event.target as HTMLInputElement).files?.[0] ?? null;
  error.value = null;
  if (chosen && !DOCUMENT_TYPES.includes(chosen.type)) {
    error.value = 'Formato no admitido: sube un PDF o una imagen (JPG, PNG o WebP).';
    clearFile();
  } else if (chosen && chosen.size > MAX_DOCUMENT_BYTES) {
    error.value = 'El documento puede ocupar como mucho 10 MB.';
    clearFile();
  } else {
    file.value = chosen;
  }
}

const year = (value: Year) => (value === '' ? null : value);
const request = (): QualificationRequest => ({
  kind: form.kind,
  title: form.title.trim(),
  institution: form.institution.trim() || null,
  startYear: year(form.startYear),
  endYear: form.inProgress ? null : year(form.endYear),
  inProgress: form.inProgress,
  details: form.details.trim() || null,
  isPublic: form.isPublic,
  showsDocument: form.isPublic && form.showsDocument,
});

async function save() {
  tried.value = true;
  if (invalid.value.title) return void (error.value = 'Pon el nombre del título.');
  if (invalid.value.startYear || invalid.value.endYear)
    return void (error.value = `Revisa los años: van de ${FIRST_YEAR} a ${thisYear} y el de fin no puede ser anterior al de inicio.`);

  busy.value = true;
  error.value = null;
  try {
    const current = props.qualification;
    let list = current ? await api.coaches.updateQualification(current.id, request()) : await api.coaches.addQualification(request());
    const id = current?.id ?? list.find((q) => !props.knownIds.includes(q.id))?.id;
    try {
      if (id && file.value) list = await api.coaches.uploadQualificationDocument(id, await withoutImageMetadata(file.value, MAX_DOCUMENT_BYTES));
      else if (id && dropDocument.value && current?.document) list = await api.coaches.deleteQualificationDocument(id);
    } catch (e) {
      toast.error(errorMessage(e), { title: 'La titulación se ha guardado, pero el documento no' });
    }
    emit('saved', list);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}

async function remove() {
  const q = props.qualification;
  if (!q) return;
  const ok = await confirmDialog({
    title: `Borrar «${q.title}»`,
    message: q.document ? 'Se borra la titulación con su documento. No se puede deshacer.' : 'Se borra la titulación. No se puede deshacer.',
    confirmLabel: 'Borrar',
    danger: true,
  });
  if (!ok) return;
  busy.value = true;
  error.value = null;
  try {
    emit('saved', await api.coaches.deleteQualification(q.id));
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Modal :open="open" :title="qualification ? 'Editar la titulación' : 'Añadir una titulación'" size="md" @close="emit('close')">
    <form id="qualification-form" class="space-y-4" novalidate @submit.prevent="save">
      <Alert v-if="error" kind="error">{{ error }}</Alert>

      <!-- min-w-0: un fieldset no encoge por debajo de su contenido y en 280 px se saldría de la ventana. -->
      <fieldset :disabled="busy" class="min-w-0 space-y-4">
        <div>
          <span class="label">Tipo</span>
          <ChoiceToggle v-model="form.kind" :options="QUALIFICATION_KINDS" label="Tipo de titulación" min-item="7.5rem" />
        </div>

        <div>
          <label class="label" for="qualification-title">Título</label>
          <input
            id="qualification-title"
            v-model="form.title"
            type="text"
            :maxlength="TITLE_MAX"
            class="input w-full"
            :aria-invalid="invalid.title"
            autocomplete="off"
            placeholder="Licencia UEFA B, Grado en Fisioterapia…"
          />
          <div v-if="suggestions.length" class="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Propuestas para el título">
            <button
              v-for="suggestion in suggestions"
              :key="suggestion"
              type="button"
              class="rounded-full border border-line px-2.5 py-1 text-left text-xs text-slate-600 transition hover:bg-surface-3"
              @click="form.title = suggestion"
            >
              {{ suggestion }}
            </button>
          </div>
        </div>

        <label class="block">
          <span class="label">Dónde la hiciste</span>
          <input v-model="form.institution" type="text" :maxlength="INSTITUTION_MAX" class="input w-full" :placeholder="INSTITUTION_HINTS[form.kind]" />
        </label>

        <div class="@container">
          <div class="grid grid-cols-1 gap-3 @[18rem]:grid-cols-2">
            <label class="block min-w-0">
              <span class="label">Año de inicio</span>
              <input
                v-model.number="form.startYear"
                type="number"
                inputmode="numeric"
                :min="FIRST_YEAR"
                :max="thisYear"
                class="input w-full min-w-0"
                :aria-invalid="invalid.startYear"
                placeholder="Opcional"
              />
            </label>
            <label class="block min-w-0">
              <span class="label">Año en que la obtuviste</span>
              <input
                v-model.number="form.endYear"
                type="number"
                inputmode="numeric"
                :min="FIRST_YEAR"
                :max="thisYear"
                class="input w-full min-w-0"
                :aria-invalid="invalid.endYear"
                :disabled="form.inProgress"
                :placeholder="form.inProgress ? 'La estás cursando' : 'Opcional'"
              />
            </label>
          </div>
          <label class="mt-2 inline-flex items-center gap-2 text-sm text-slate-700">
            <input v-model="form.inProgress" type="checkbox" class="h-4 w-4 accent-brand-500" />La estoy cursando
          </label>
        </div>

        <label class="block">
          <span class="label">Detalles</span>
          <textarea
            v-model="form.details"
            :maxlength="DETAILS_MAX"
            rows="3"
            class="input w-full"
            placeholder="Especialidad, horas, número de colegiado… (opcional)"
          />
        </label>

        <div>
          <span class="label">Documento</span>
          <div v-if="currentDocument && !file" class="mb-1.5 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs">
            <Icon :icon="documentIcon(currentDocument.contentType)" class="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span class="min-w-0 flex-1 font-medium text-slate-800 [overflow-wrap:anywhere]">{{ currentDocument.fileName }}</span>
            <span class="text-slate-500">{{ formatBytes(currentDocument.sizeBytes) }}</span>
            <button type="button" class="btn-ghost-danger px-1.5 py-1" @click="dropDocument = true"><Icon icon="trash" class="mr-1 h-3 w-3" />Quitar</button>
          </div>
          <p v-else-if="dropDocument && !file" class="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            Se quitará al guardar.
            <button type="button" class="btn-ghost btn-sm px-2" @click="dropDocument = false">Deshacer</button>
          </p>
          <input
            ref="fileInput"
            type="file"
            :accept="DOCUMENT_ACCEPT"
            aria-label="Documento que acredita la titulación"
            class="block w-full text-xs text-slate-600 file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface-3 file:px-2.5 file:py-1.5 file:text-xs file:font-medium"
            @change="pick"
          />
          <p class="mt-1 text-2xs text-slate-500">
            {{ currentDocument ? 'Elige otro para sustituirlo. ' : '' }}El título escaneado o una foto: PDF o imagen (JPG, PNG o WebP), hasta 10 MB.
          </p>
        </div>

        <div class="space-y-3 rounded-xl border border-line bg-surface-2 p-3">
          <ToggleSwitch v-model="form.isPublic" label="Pública en tu perfil">
            <p class="text-xs text-slate-500">{{ form.isPublic ? 'La ve cualquier cuenta con sesión que abra tu perfil.' : 'Solo la ves tú.' }}</p>
          </ToggleSwitch>
          <ToggleSwitch v-model="form.showsDocument" label="Enseñar también el documento" :disabled="!form.isPublic || !hasDocument">
            <p class="flex items-start gap-1 text-xs text-slate-500">
              <span class="min-w-0">{{ shareHint }}</span>
              <InfoTip class="-my-1 shrink-0" label="Antes de enseñar el documento">
                Un título suele llevar tu DNI y tu fecha de nacimiento. Si no quieres darlos, tápalos antes de subirlo o deja
                el documento solo para ti: la titulación se ve igual.
              </InfoTip>
            </p>
          </ToggleSwitch>
        </div>
      </fieldset>
    </form>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button v-if="qualification" type="button" class="btn-ghost-danger mr-auto" :disabled="busy" @click="remove">
          <Icon icon="trash" class="mr-1.5 h-3 w-3" />Borrar
        </button>
        <button type="button" class="btn-ghost" :disabled="busy" @click="emit('close')">Cancelar</button>
        <button v-busy="busy" type="submit" form="qualification-form" class="btn-primary" :disabled="busy">
          {{ qualification ? 'Guardar' : 'Añadir la titulación' }}
        </button>
      </div>
    </template>
  </Modal>
</template>
