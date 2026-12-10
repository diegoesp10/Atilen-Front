<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import FederationRosterImport from '@/components/squads/FederationRosterImport.vue';
import type { SquadDetailDto, SquadVisibility } from '@/types/api';
import { callUpMax, callUpMin, callUpModeOptions, visibilityOptions, type CallUpMode } from './squadPlayers';

/**
 * «Gestión de la plantilla» (solo el cuerpo técnico): la visibilidad, a cuántos se convoca (con su formulario, que se
 * pone como está guardado cada vez que cambia) y las fichas de la federación. Lo que se guarda lo hace la página.
 */
const props = defineProps<{ squadId: string; visibility: SquadVisibility; savedCallUpSize: number | null; busy: boolean }>();
const emit = defineEmits<{
  setVisibility: [visibility: SquadVisibility];
  saveCallUpSize: [size: number | null];
  imported: [fresh: SquadDetailDto];
  notice: [text: string];
  error: [text: string];
}>();

const callUpMode = ref<CallUpMode>('ask');
const callUpSize = ref<number | null>(null);
watch(
  () => props.savedCallUpSize,
  (size) => {
    callUpMode.value = size ? 'fixed' : 'ask';
    callUpSize.value = size ?? null;
  },
  { immediate: true },
);
const callUpSizeValid = computed(() => callUpSize.value !== null && Number.isInteger(callUpSize.value) && callUpSize.value >= callUpMin && callUpSize.value <= callUpMax);
const callUpChanged = computed(() => {
  const saved = props.savedCallUpSize;
  return callUpMode.value === 'ask' ? saved !== null : saved !== callUpSize.value;
});
const callUpBlocked = computed(() => {
  if (props.busy) return 'Espera a que termine lo que se está guardando';
  if (!callUpChanged.value) return 'No has cambiado nada';
  if (callUpMode.value === 'fixed' && !callUpSizeValid.value) return `Pon un número de ${callUpMin} a ${callUpMax}`;
  return undefined;
});

const saveCallUpSize = () => emit('saveCallUpSize', callUpMode.value === 'fixed' ? callUpSize.value : null);
</script>

<template>
  <section class="card mb-6">
    <h2 class="font-semibold text-slate-900">Gestión de la plantilla</h2>
    <div class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Visibilidad</p>
        <ChoiceToggle
          class="mt-2"
          :model-value="visibility"
          :options="visibilityOptions"
          label="Visibilidad"
          :busy="busy"
          :disabled="busy"
          @update:model-value="emit('setVisibility', $event)"
        />
        <p class="mt-2 text-xs text-slate-500">
          <template v-if="visibility === 'Private'">Solo el club, el cuerpo técnico y los jugadores vinculados ven actas, estadísticas y vídeos. Nadie de fuera puede pedir acceso; solo quien reciba un pase.</template>
          <template v-else>Lo interno sigue siendo privado, pero cualquiera puede pedirle al club el acta interna o el vídeo de un partido; solo lo ve quien canjee el pase que le des (gratis o con precio). Sus medias cuentan en la comparativa de la liga.</template>
        </p>
      </div>

      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Convocatorias</p>
        <ChoiceToggle v-model="callUpMode" class="mt-2" :options="callUpModeOptions" label="A cuántos se convoca" :disabled="busy" />
        <div v-if="callUpMode === 'fixed'" class="mt-2 flex items-center gap-2">
          <label for="callup-size" class="text-sm text-slate-600">Convocados</label>
          <input id="callup-size" v-model.number="callUpSize" type="number" :min="callUpMin" :max="callUpMax" step="1" class="input w-20 px-2 py-1 text-sm" />
        </div>
        <p class="mt-2 text-xs text-slate-500">
          El número es exacto: al convocar no se puede marcar a más y, si se envía con menos, el cuerpo técnico y el club reciben un aviso de que
          faltan jugadores hasta completarla. <template v-if="callUpMode === 'ask'">Se pregunta al empezar cada convocatoria.</template>
        </p>
        <button v-busy="busy" type="button" class="btn-secondary btn-sm mt-3" :disabled="!!callUpBlocked" :title="callUpBlocked" @click="saveCallUpSize">Guardar</button>
      </div>

      <FederationRosterImport :squad-id="squadId" :disabled="busy" @imported="emit('imported', $event)" @notice="emit('notice', $event)" @error="emit('error', $event)" />
    </div>
  </section>
</template>
