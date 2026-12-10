<script setup lang="ts">
import { computed, ref } from 'vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { CoachQualificationDto } from '@/types/api';
import QualificationFormModal from './QualificationFormModal.vue';
import QualificationItem from './QualificationItem.vue';
import { MAX_QUALIFICATIONS } from './qualificationOptions';

/**
 * Titulaciones del perfil de un técnico (entrenador, segundo, fisio, preparador…): sus títulos de entrenador, estudios y
 * cursos, como en un currículum. En el suyo las ve todas y las añade, cambia o borra; en el de otro solo salen las que él
 * ha hecho públicas (si no hay ninguna, la tarjeta no se pinta).
 */
const props = defineProps<{ isMe: boolean }>();
const qualifications = defineModel<CoachQualificationDto[]>({ required: true });

const editing = ref<CoachQualificationDto | null>(null);
const formOpen = ref(false);
const full = computed(() => qualifications.value.length >= MAX_QUALIFICATIONS);
const knownIds = computed(() => qualifications.value.map((q) => q.id));

function openForm(qualification: CoachQualificationDto | null) {
  editing.value = qualification;
  formOpen.value = true;
}

function onSaved(list: CoachQualificationDto[]) {
  qualifications.value = list;
  formOpen.value = false;
}
</script>

<template>
  <section v-if="isMe || qualifications.length > 0" class="card mb-6">
    <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div class="min-w-0">
        <h2 class="flex items-center gap-1.5 font-semibold text-slate-900">
          <Icon icon="graduation-cap" class="mr-0.5 h-4 w-4 text-slate-400" />
          <span>Titulaciones</span>
          <InfoTip v-if="props.isMe" class="-my-1" label="Quién ve tus titulaciones">
            Tus títulos de entrenador, estudios y cursos, como en un currículum. De entrada solo los ves tú: los que hagas
            públicos salen en tu perfil para cualquier cuenta con sesión, y su documento solo si eliges enseñarlo. Atilen no
            comprueba los títulos: lo que pongas es responsabilidad tuya.
          </InfoTip>
          <InfoTip v-else class="-my-1" label="De dónde salen las titulaciones">
            Las escribe el propio técnico, con el documento si quiere enseñarlo. Atilen no comprueba los títulos.
          </InfoTip>
        </h2>
        <p class="text-xs text-slate-500">Títulos de entrenador, estudios y cursos.</p>
      </div>
      <button
        v-if="props.isMe"
        type="button"
        class="btn-secondary btn-sm shrink-0"
        :disabled="full"
        :title="full ? `Puedes tener como mucho ${MAX_QUALIFICATIONS} titulaciones: borra alguna para añadir otra` : undefined"
        @click="openForm(null)"
      >
        <Icon icon="plus" class="mr-1 h-3 w-3" />Añadir titulación
      </button>
    </div>

    <p v-if="qualifications.length === 0" class="mt-4 text-sm text-slate-500">
      Todavía no has añadido ninguna. Añade tu título de entrenador, tus estudios o tus cursos y decide cuáles enseñas.
    </p>
    <ul v-else class="mt-2 divide-y divide-line">
      <QualificationItem v-for="q in qualifications" :key="q.id" :qualification="q" :is-me="props.isMe" @edit="openForm(q)" />
    </ul>

    <QualificationFormModal v-if="props.isMe" :open="formOpen" :qualification="editing" :known-ids="knownIds" @close="formOpen = false" @saved="onSaved" />
  </section>
</template>
