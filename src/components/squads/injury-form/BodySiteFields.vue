<script setup lang="ts">
import type { ChoiceOption } from '@/components/ui/choice';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import type { BodySide, BodySiteDto, InjuryTypeDto } from '@/types/api';
import { sideOptions, sideQuestion, siteQuestion } from '@/utils/injuryAnatomy';

// Dónde fue en el cuerpo, lo que pregunta el tipo: el sitio de su clase (el músculo, el hueso…), el lado si es par y lo que
// precisa el sitio fijo (qué ligamento de la rodilla), con cómo quedará escrito.
defineProps<{
  formId: string;
  typeDef: InjuryTypeDto | null;
  sitesLoaded: boolean;
  sitesError: string | null;
  baseSite: BodySiteDto | null;
  offered: BodySiteDto[];
  siteOptions: SelectOption[];
  /** El sitio elegido (sin precisar, null). */
  site: string | null;
  asksSide: boolean;
  sideSite: BodySiteDto | null;
  refineOptions: ChoiceOption<string>[];
  refineQuestion: string;
  locationPreview: string | null;
}>();
const side = defineModel<BodySide | null>('side', { required: true });
const emit = defineEmits<{ chooseSite: [code: string | null] }>();
</script>

<template>
  <p v-if="!sitesLoaded" class="text-xs" :class="sitesError ? 'field-error' : 'text-slate-500'">
    {{ sitesError ? `No se ha podido cargar la lista de sitios del cuerpo: ${sitesError}` : 'Cargando los sitios del cuerpo…' }}
  </p>
  <template v-else>
    <div v-if="!baseSite && typeDef?.siteKind">
      <label class="label" :for="`${formId}-site`">{{ siteQuestion(typeDef.siteKind) }}</label>
      <SearchSelect
        :id="`${formId}-site`"
        placeholder="Elige de la lista"
        searchable
        :model-value="site"
        :options="siteOptions"
        @update:model-value="emit('chooseSite', $event as string | null)"
      />
      <p v-if="typeDef.siteKind === 'Muscle'" class="mt-1 text-2xs text-slate-500">
        Si no se sabe el músculo exacto, elige su grupo (isquiotibiales, cuádriceps, gemelos y sóleo…).
      </p>
    </div>
    <div v-if="asksSide && sideSite">
      <p class="label">{{ sideQuestion(sideSite) }}</p>
      <ChoiceToggle :model-value="side" :options="sideOptions(sideSite)" :label="sideQuestion(sideSite)" @update:model-value="side = $event" />
    </div>
    <div v-if="baseSite && offered.length">
      <p class="label">{{ refineQuestion }} <span class="font-normal text-slate-400">(si se sabe)</span></p>
      <ChoiceToggle
        v-if="refineOptions.length <= 6"
        :model-value="site ?? baseSite.code"
        :options="refineOptions"
        :label="refineQuestion"
        @update:model-value="emit('chooseSite', $event)"
      />
      <SearchSelect
        v-else
        :aria-label="refineQuestion"
        searchable
        :model-value="site ?? baseSite.code"
        :options="refineOptions.map((o) => ({ value: o.value, label: o.label }))"
        @update:model-value="emit('chooseSite', $event as string | null)"
      />
    </div>
    <p v-if="locationPreview" class="text-xs text-slate-600"><Icon icon="location-dot" class="mr-1 h-3 w-3 text-slate-400" />Quedará como: <strong class="font-semibold">{{ locationPreview }}</strong></p>
  </template>
</template>
