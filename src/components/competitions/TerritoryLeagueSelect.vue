<script setup lang="ts">
import { computed } from 'vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { firstChoice, optionsInTerritory, territoryOptions, type TerritoryOption } from '@/utils/territories';

/**
 * Cómo se elige una liga en toda la aplicación: primero el ámbito (Nacional o la comunidad que la organiza) y luego la
 * liga de ese ámbito. Los ámbitos salen de las propias opciones, así que una comunidad nueva aparece sola en cuanto el
 * backend tiene ligas suyas. Al cambiar de ámbito se elige la primera liga del nuevo (la de tu club, que va arriba):
 * todas las pantallas que lo usan enseñan siempre una liga. Sirve igual para las categorías de los árbitros.
 *
 * Los dos desplegables van uno al lado del otro cuando su caja da para los dos y, si no, uno debajo del otro (se mide la
 * caja con @container, no la ventana: lo mismo vale en una cabecera que en una tarjeta estrecha de la portada).
 */
const props = withDefaults(
  defineProps<{
    /** La liga (o categoría) elegida. */
    modelValue: string | null;
    /** Todas las ligas (o categorías), ya ordenadas y con las de tu club arriba si toca, cada una con su ámbito. */
    options: readonly TerritoryOption[];
    /** Prefijo de los id de los dos desplegables. */
    id: string;
    /** Nombre del segundo desplegable, femenino: «Liga» o «Categoría». */
    label?: string;
    /** Cómo se cuentan sus opciones junto a cada ámbito: singular y plural. */
    noun?: readonly [string, string];
  }>(),
  { label: 'Liga', noun: () => ['liga', 'ligas'] as const },
);
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const selected = computed(() => props.options.find((o) => o.value === props.modelValue) ?? null);
const territoryId = computed(() => selected.value?.territory.id ?? null);
const territories = computed(() => territoryOptions(props.options, props.noun));
const inTerritory = computed(() => optionsInTerritory(props.options, territoryId.value));

function chooseTerritory(id: string | number | null) {
  if (typeof id !== 'string' || id === territoryId.value) return;
  const first = firstChoice(optionsInTerritory(props.options, id));
  if (first) emit('update:modelValue', first);
}

function choose(value: string | number | null) {
  if (typeof value === 'string' && value !== props.modelValue) emit('update:modelValue', value);
}
</script>

<template>
  <div class="@container">
    <div class="grid gap-x-3 gap-y-2 @lg:grid-cols-[minmax(0,12rem)_minmax(0,24rem)]">
      <div class="min-w-0">
        <span class="label">Ámbito</span>
        <SearchSelect
          :id="`${id}-territory`"
          :model-value="territoryId"
          :options="territories"
          searchable
          aria-label="Ámbito"
          placeholder="Elige el ámbito"
          @update:model-value="chooseTerritory"
        />
      </div>
      <div class="min-w-0">
        <span class="label">{{ label }}</span>
        <SearchSelect
          :id="`${id}-league`"
          :model-value="modelValue"
          :options="inTerritory"
          searchable
          :disabled="!territoryId"
          :aria-label="label"
          :placeholder="territoryId ? `Elige la ${label.toLowerCase()}` : 'Elige antes el ámbito'"
          @update:model-value="choose"
        />
      </div>
    </div>
  </div>
</template>
