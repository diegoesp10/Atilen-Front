<script setup lang="ts">
import { computed } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import type { InjuryDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { daysBetween, daysLabel } from './injuryPanel';

// El alta: con su día (por defecto hoy), que cierra el contador; dice cuántos días de baja salen frente a los previstos.
const props = defineProps<{
  /** La lesión a la que se da el alta; null con la ventana cerrada. */
  closing: InjuryDto | null;
  today: string;
  error: string | null;
  busy: boolean;
  /** Por qué no se puede dar el alta todavía; undefined si se puede. */
  blocked?: string;
}>();
const returnedOn = defineModel<string>('returnedOn', { required: true });
const emit = defineEmits<{ close: []; confirm: [] }>();

const closingDays = computed(() => (props.closing && returnedOn.value ? daysBetween(props.closing.startedOn, returnedOn.value) : null));
</script>

<template>
  <Modal :open="!!closing" :title="closing ? `Dar de alta a ${closing.playerName}` : 'Dar de alta'" size="md" @close="emit('close')">
    <form id="injury-close-form" class="space-y-4" @submit.prevent="emit('confirm')">
      <Alert v-if="error" kind="error">{{ error }}</Alert>
      <div>
        <label class="label" for="injury-returned">Día del alta</label>
        <input id="injury-returned" v-model="returnedOn" type="date" required class="input w-44" :min="closing?.startedOn" :max="today" />
      </div>
      <p v-if="closing && closingDays !== null && closingDays >= 0" class="text-sm text-slate-600">
        Del parte ({{ formatDate(closing.startedOn) }}) al alta: <strong class="text-slate-900">{{ daysLabel(closingDays) }} de baja</strong><template v-if="closing.initialExpectedDays != null">, con {{ closing.initialExpectedDays }} previstos al dar el parte</template>.
      </p>
      <p class="text-xs text-slate-500">La lesión pasa al historial y deja de salir como lesionado en la plantilla, las convocatorias y los entrenamientos.</p>
    </form>
    <template #footer>
      <div class="flex justify-end gap-2">
        <button type="button" class="btn-ghost" @click="emit('close')">Cancelar</button>
        <button type="submit" form="injury-close-form" class="btn-primary" v-busy="busy" :disabled="!!blocked" :title="blocked">Dar de alta</button>
      </div>
    </template>
  </Modal>
</template>
