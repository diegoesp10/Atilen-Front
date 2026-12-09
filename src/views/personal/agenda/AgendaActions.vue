<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { SquadSummaryDto } from '@/types/api';

/**
 * Los botones de encima del calendario: de la plantilla a la vista, su biblioteca y los de prueba; y la sesión propia o
 * el entrenamiento nuevo.
 */
defineProps<{
  chosen: SquadSummaryDto | null;
  hasSquads: boolean;
  canManage: boolean;
  activeTrials: number;
  newTrainingHint: string;
}>();
const emit = defineEmits<{ library: []; trials: []; own: []; newTraining: [] }>();
</script>

<template>
  <div class="mb-4 flex flex-wrap items-center justify-end gap-2">
    <template v-if="chosen">
      <button type="button" class="btn-secondary" :title="`Los ejercicios de ${chosen.teamName}, los que usa su cuerpo técnico al preparar sus entrenamientos`" @click="emit('library')">
        <Icon icon="list-ol" class="mr-1.5 h-3.5 w-3.5" />Biblioteca de la plantilla
      </button>
      <button v-if="canManage" type="button" class="btn-secondary" title="Los que vienen a entrenar sin ficha" @click="emit('trials')">
        <Icon icon="user" class="mr-1.5 h-3.5 w-3.5" />A prueba
        <Badge v-if="activeTrials" tone="amber">{{ activeTrials }}</Badge>
      </button>
    </template>
    <!-- Dos cosas distintas: la sesión propia es solo del técnico (sin jugadores) y el entrenamiento, de la plantilla.
         Con plantilla, el principal es el entrenamiento; sin ella, la sesión propia es lo único que hay. Van juntos, con
         el «i» que los explica, para que al partir línea no se separen. -->
    <div class="flex flex-wrap items-center justify-end gap-2">
      <InfoTip v-if="hasSquads" label="Sesión propia o entrenamiento">
        <p><strong>Nueva sesión propia</strong>: solo para ti, en tu agenda. Con tus ejercicios, sin jugadores ni citación.</p>
        <p class="mt-2"><strong>Nuevo entrenamiento</strong>: el de la plantilla. Sus jugadores lo ven en su agenda y reciben la citación, avisan si van a faltar y pasas lista.</p>
      </InfoTip>
      <button type="button" :class="hasSquads ? 'btn-secondary' : 'btn-primary'" title="Solo para ti, en tu agenda: con tus ejercicios, sin jugadores ni citación" @click="emit('own')">
        <Icon icon="pen" class="mr-1.5 h-3.5 w-3.5" />Nueva sesión propia
      </button>
      <button v-if="hasSquads" type="button" class="btn-primary" :title="newTrainingHint" @click="emit('newTraining')">
        <Icon icon="people-group" class="mr-1.5 h-3.5 w-3.5" />Nuevo entrenamiento
      </button>
    </div>
  </div>
</template>
