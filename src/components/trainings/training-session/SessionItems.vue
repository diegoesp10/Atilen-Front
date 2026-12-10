<script setup lang="ts">
import { computed } from 'vue';
import TrainingItemsEditor from '@/components/trainings/TrainingItemsEditor.vue';
import type { ExerciseDto, TrainingCatalogDto, TrainingItemInput, TrainingSessionDto } from '@/types/api';
import { formatDurationMinutes } from '@/utils/format';

// Los ejercicios preparados: el cuerpo técnico los cambia mientras la sesión no ha pasado y, al guardarlos, la sesión
// dura lo que suman; antes avisa de lo que impide guardarlos.
const props = defineProps<{
  session: TrainingSessionDto;
  library: ExerciseDto[];
  catalog: TrainingCatalogDto | null;
  canChange: boolean;
  itemsDirty: boolean;
  itemsTotal: number;
  itemsProblem: string | null;
  /** Guardando los ejercicios: el botón da vueltas. */
  saving: boolean;
  /** Hay una acción en marcha. */
  busy: boolean;
}>();
const items = defineModel<TrainingItemInput[]>('items', { required: true });
const emit = defineEmits<{ save: [] }>();

const exerciseTypes = computed(() => props.catalog?.exerciseTypes ?? []);
</script>

<template>
  <section class="mb-6">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">Ejercicios <span class="font-normal normal-case text-slate-400">· {{ items.length ? `${formatDurationMinutes(itemsTotal)} en total` : `la sesión dura ${formatDurationMinutes(session.durationMinutes)}` }}</span></h3>
      <button v-if="canChange" v-busy="saving" type="button" class="btn-primary btn-sm" :disabled="busy || !itemsDirty || !!itemsProblem" :title="itemsProblem ?? undefined" @click="emit('save')">Guardar ejercicios</button>
    </div>
    <p v-if="canChange && itemsProblem" class="mb-2 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-xs text-warning-strong" role="status">
      <Icon icon="triangle-exclamation" class="mr-1 h-3 w-3" />Aún no se pueden guardar: {{ itemsProblem }}
    </p>
    <p v-else-if="canChange && itemsDirty && items.length && itemsTotal !== session.durationMinutes" class="mb-2 text-xs text-slate-500">
      Al guardar, la sesión pasará a durar <strong class="text-slate-700">{{ formatDurationMinutes(itemsTotal) }}</strong>, la suma de los ejercicios.
    </p>
    <TrainingItemsEditor v-model="items" :library="library" :exercise-types="exerciseTypes" :max-items="catalog?.maxItems ?? 40" :readonly="!canChange" />
  </section>
</template>
