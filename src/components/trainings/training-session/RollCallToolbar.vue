<script setup lang="ts">
import GroupByPositionToggle from '@/components/ui/GroupByPositionToggle.vue';
import type { AttendanceStatus } from '@/types/api';

// Encima de la lista: agrupar por posición y, para el cuerpo técnico, marcar a todos, apuntar quién se lesionó en la
// sesión (ya empezada) y guardar la asistencia.
defineProps<{
  canEdit: boolean;
  started: boolean;
  finished: boolean;
  canRecordInjuries: boolean;
  attendanceDirty: boolean;
  /** Hay una acción en marcha. */
  busy: boolean;
  /** Guardando la asistencia: el botón da vueltas. */
  saving: boolean;
  /** Pidiendo las lesiones de la plantilla para el formulario. */
  injuryLoading: boolean;
}>();
const grouped = defineModel<boolean>('grouped', { required: true });
const emit = defineEmits<{ markAll: [status: AttendanceStatus]; recordInjury: []; save: [] }>();
</script>

<template>
  <div class="mb-2 flex flex-wrap items-center gap-2 text-xs">
    <GroupByPositionToggle v-model="grouped" />
    <template v-if="canEdit">
      <span class="text-slate-500">Marcar a todos:</span>
      <button v-if="started" type="button" class="btn-secondary btn-sm px-2" @click="emit('markAll', 'Attended')">Vinieron (salvo los que avisaron)</button>
      <button v-if="!finished" type="button" class="btn-secondary btn-sm px-2" @click="emit('markAll', 'Expected')">Cuentan con venir</button>
      <button
        v-if="canRecordInjuries"
        v-busy="injuryLoading"
        type="button"
        class="btn-secondary btn-sm px-2"
        :disabled="busy || injuryLoading"
        title="Apunta quién se lesionó en esta sesión: queda como el sitio donde se lesionó y desde ahí sale de baja"
        @click="emit('recordInjury')"
      ><Icon icon="user-injured" class="mr-1 h-3 w-3" />Se lesionó alguien</button>
      <button
        v-busy="saving"
        type="button"
        class="btn-primary btn-sm ml-auto"
        :disabled="busy || !attendanceDirty"
        :title="!busy && !attendanceDirty ? 'No hay cambios que guardar' : undefined"
        @click="emit('save')"
      >Guardar asistencia</button>
    </template>
  </div>
</template>
