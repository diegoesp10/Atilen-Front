<script setup lang="ts">
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import type { InjuryOccasionDto } from '@/types/api';
import { occasionIcon, occasionPlace } from '@/utils/injuryOccasion';
import { capitalize, whereOptions, type Where } from './injuryForm';

// Dónde se lesionó: así se sabe cuándo fue. Si viene dado (la crónica, el entrenamiento desde el que se registra), solo se
// enseña; si no, se elige el partido, el entrenamiento o «en otro sitio».
defineProps<{
  formId: string;
  lockOccasion: boolean;
  initialOccasion: InjuryOccasionDto | null;
  where: Where;
  /** null mientras se cargan. */
  occasions: InjuryOccasionDto[] | null;
  occasionId: string | null;
  occasionOptions: SelectOption[];
  occasionsError: string | null;
  /** En una recaída, el alta de la anterior: lo de antes no se ofrece. */
  startMin?: string;
}>();
const emit = defineEmits<{ where: [where: Where]; occasion: [id: string | null] }>();
</script>

<template>
  <div>
    <p :id="`${formId}-where`" class="label">¿Dónde se lesionó?</p>
    <p v-if="lockOccasion && initialOccasion" class="flex items-start gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-slate-700" :aria-labelledby="`${formId}-where`">
      <Icon :icon="occasionIcon(initialOccasion)" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
      <span class="min-w-0 break-words">{{ capitalize(occasionPlace(initialOccasion)) }}</span>
    </p>
    <template v-else>
      <ChoiceToggle :model-value="where" :options="whereOptions" label="¿Dónde se lesionó?" @update:model-value="emit('where', $event)" />
      <div v-if="where !== 'None'" class="mt-2">
        <SearchSelect
          :id="`${formId}-occasion`"
          :aria-label="where === 'Match' ? 'Partido en que se lesionó' : 'Entrenamiento en que se lesionó'"
          :placeholder="occasions === null ? 'Cargando…' : where === 'Match' ? 'Elige el partido' : 'Elige el entrenamiento'"
          :disabled="occasions === null"
          :model-value="occasionId"
          :options="occasionOptions"
          @update:model-value="emit('occasion', $event as string | null)"
        />
        <p v-if="occasions !== null && occasionOptions.length === 0" class="mt-1 text-xs text-slate-500">
          {{ where === 'Match' ? 'Aún no se ha jugado ningún partido esta temporada' : 'Aún no ha empezado ningún entrenamiento de la plantilla' }}{{
            startMin ? ' después del alta de la lesión anterior' : '' }}.
        </p>
      </div>
      <p v-if="occasionsError" class="field-error">No se han podido cargar los partidos y entrenamientos: {{ occasionsError }}</p>
      <p class="mt-1 text-2xs text-slate-500">
        Así queda cuándo fue: el partido la enseña como registrada y el entrenamiento, que se lesionó allí. «En otro sitio» si fue fuera del equipo o no se sabe.
      </p>
    </template>
  </div>
</template>
