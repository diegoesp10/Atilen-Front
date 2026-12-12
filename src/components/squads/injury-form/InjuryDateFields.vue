<script setup lang="ts">
import type { InjuryOccasionDto } from '@/types/api';
import { formatDate } from '@/utils/format';

// La fecha del parte (desde ella cuentan los días de baja; con atajo al día del partido o del entrenamiento) y la vuelta
// prevista. Al cambiar el parte se vuelve a proponer la vuelta.
defineProps<{
  formId: string;
  today: string;
  /** Lo más pronto que puede ser el parte. */
  startedMin?: string;
  selectedOccasion: InjuryOccasionDto | null;
  fieldErrors: Record<string, string[]>;
}>();
const startedOn = defineModel<string>('startedOn', { required: true });
const expectedReturnOn = defineModel<string>('expectedReturnOn', { required: true });
const emit = defineEmits<{ propose: []; useOccasionDay: [] }>();
</script>

<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <div>
      <label class="label" :for="`${formId}-start`">Fecha del parte</label>
      <input :id="`${formId}-start`" v-model="startedOn" type="date" required class="input" :min="startedMin" :max="today" @change="emit('propose')" />
      <p class="mt-1 text-2xs text-slate-500">Desde ese día cuentan los días de baja.</p>
      <button
        v-if="selectedOccasion && startedOn !== selectedOccasion.day && selectedOccasion.day <= today"
        type="button"
        class="mt-1 text-left text-2xs font-medium text-brand-500 underline underline-offset-2 hover:text-brand-700"
        @click="emit('useOccasionDay')"
      >
        Poner el día {{ selectedOccasion.kind === 'Match' ? 'del partido' : 'del entrenamiento' }} ({{ formatDate(selectedOccasion.day) }})
      </button>
    </div>
    <div>
      <label class="label" :for="`${formId}-return`">Vuelta prevista <span class="font-normal text-slate-400">(opcional)</span></label>
      <input :id="`${formId}-return`" v-model="expectedReturnOn" type="date" class="input" :min="startedOn" />
      <p v-if="fieldErrors.expectedReturnOn" class="field-error">{{ fieldErrors.expectedReturnOn[0] }}</p>
    </div>
  </div>
</template>
