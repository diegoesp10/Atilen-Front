<script setup lang="ts">
// Los botones de quien prepara la convocatoria. Enviada, la lista queda fija y solo se puede «Modificar la convocatoria»;
// mientras se prepara o se modifica, guardar el borrador, repasarla para enviarla (o avisar a quien cambie) y, al
// modificar, cancelar los cambios. Los botones dicen al pasar por encima por qué no se puede todavía.
defineProps<{
  locked: boolean;
  editable: boolean;
  editing: boolean;
  published: boolean;
  /** Hay una acción en marcha. */
  busy: boolean;
  /** Guardando el borrador: el botón da vueltas. */
  savingDraft: boolean;
  draftBlocked?: string;
  sendBlocked?: string;
}>();
const emit = defineEmits<{ edit: []; cancel: []; saveDraft: []; review: [] }>();
</script>

<template>
  <div v-if="locked" class="flex flex-col gap-2">
    <button type="button" class="btn-secondary" :disabled="busy" :title="busy ? 'Espera a que termine lo que se está guardando' : undefined" @click="emit('edit')">
      <Icon icon="pen" class="mr-1.5 h-3.5 w-3.5" />Modificar la convocatoria
    </button>
    <p class="text-xs text-slate-500">Ya está enviada: la lista queda fija para que nadie cambie a un jugador sin querer. Para cambiar a quién llevas o la cita, modifícala; antes de guardar verás quién entra y quién sale.</p>
  </div>
  <div v-else-if="editable" class="flex flex-col gap-2">
    <button v-if="!published" v-busy="savingDraft" type="button" class="btn-secondary" :disabled="!!draftBlocked" :title="draftBlocked" @click="emit('saveDraft')">Guardar borrador</button>
    <button type="button" class="btn-primary" :disabled="!!sendBlocked" :title="sendBlocked" @click="emit('review')">
      <Icon icon="paper-plane" class="mr-1.5 h-3.5 w-3.5" />{{ published ? 'Repasar y avisar a quien cambie' : 'Repasar y enviar' }}
    </button>
    <button v-if="editing" type="button" class="btn-ghost" :disabled="busy" :title="busy ? 'Espera a que termine lo que se está guardando' : undefined" @click="emit('cancel')">Cancelar los cambios</button>
    <p class="text-xs text-slate-500">
      <template v-if="published">Antes de guardar verás quién entra y quién sale: solo reciben aviso ellos (y todos los convocados si cambia la cita); a quien entra o sale se le borra la firma anterior.</template>
      <template v-else>El borrador solo lo ve el cuerpo técnico. Antes de enviarla la repasas; al enviarla, a cada jugador con cuenta le llega el aviso de si va o no y verás quién la ha abierto (doble check verde) y quién la ha firmado.</template>
    </p>
  </div>
</template>
