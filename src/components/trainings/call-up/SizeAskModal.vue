<script setup lang="ts">
import Modal from '@/components/ui/Modal.vue';
import { SIZE_MAX, SIZE_MIN, sizeValid } from './callUp';

// La pregunta de a cuántos se convoca, al empezar una convocatoria sin número fijo (o al cambiarlo), con el de la última
// convocatoria como propuesta.
defineProps<{ open: boolean; suggestedSize?: number | null }>();
const draft = defineModel<number | null>('draft', { required: true });
const emit = defineEmits<{ close: []; confirm: [] }>();
</script>

<template>
  <Modal :open="open" title="¿A cuántos convocas?" size="md" @close="emit('close')">
    <form class="space-y-3" @submit.prevent="emit('confirm')">
      <p class="text-sm text-slate-600">
        Para este partido. Es exacto: no podrás marcar a más y, si la envías con menos, el cuerpo técnico y el club reciben un aviso de que faltan
        jugadores hasta que la completes.
      </p>
      <label class="block">
        <span class="label">Convocados</span>
        <input v-model.number="draft" type="number" :min="SIZE_MIN" :max="SIZE_MAX" step="1" required class="input w-24" />
        <span v-if="suggestedSize" class="mt-1 block text-2xs text-slate-500">Te proponemos {{ suggestedSize }}, el de tu última convocatoria.</span>
        <span v-else class="mt-1 block text-2xs text-slate-500">De {{ SIZE_MIN }} a {{ SIZE_MAX }}.</span>
      </label>
      <p class="text-xs text-slate-500">Si siempre convocas a los mismos, ponlo fijo en «Gestión de la plantilla» y no se te volverá a preguntar.</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="btn-ghost" @click="emit('close')">Ahora no</button>
        <button type="submit" class="btn-primary" :disabled="!sizeValid(draft)" :title="sizeValid(draft) ? undefined : `Pon un número de ${SIZE_MIN} a ${SIZE_MAX}`">Aceptar</button>
      </div>
    </form>
  </Modal>
</template>
