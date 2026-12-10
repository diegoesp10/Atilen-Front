<script setup lang="ts">
import { computed } from 'vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import type { TrainingCatalogDto, TrainingKind, TrainingSessionDto } from '@/types/api';

// Los datos de la sesión: sus notas y, para el cuerpo técnico mientras no ha pasado, el formulario para cambiar el tipo,
// el título, el día, la hora, los minutos (solo sin ejercicios guardados), el lugar y las notas.
const props = defineProps<{
  session: TrainingSessionDto;
  catalog: TrainingCatalogDto | null;
  canEdit: boolean;
  canChange: boolean;
  finished: boolean;
  editing: boolean;
  /** Con ejercicios guardados la sesión dura lo que suman: los minutos no se escriben. */
  savedWithItems: boolean;
  /** Guardando los datos: el botón da vueltas. */
  saving: boolean;
  /** Hay una acción en marcha. */
  busy: boolean;
}>();
const kind = defineModel<TrainingKind>('kind', { required: true });
const title = defineModel<string>('title', { required: true });
const date = defineModel<string>('date', { required: true });
const time = defineModel<string>('time', { required: true });
const durationMinutes = defineModel<number>('durationMinutes', { required: true });
const location = defineModel<string>('location', { required: true });
const notes = defineModel<string>('notes', { required: true });
const emit = defineEmits<{ edit: []; cancel: []; save: [] }>();

const kindOptions = computed<SelectOption[]>(() => (props.catalog?.kinds ?? []).map((k) => ({ value: k.kind, label: k.label, hint: k.description })));
</script>

<template>
  <section class="mb-6">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">Datos</h3>
      <button v-if="canChange && !editing" type="button" class="btn-ghost btn-sm px-2" @click="emit('edit')"><Icon icon="pen" class="mr-1 h-3 w-3" />Editar</button>
    </div>
    <p v-if="canEdit && finished" class="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
      <Icon icon="lock" class="h-3 w-3" />Ya ha pasado: no se puede cambiar. Solo se pasa lista de quién vino y quién faltó.
    </p>
    <form v-if="editing && canChange" class="grid gap-3 sm:grid-cols-2" @submit.prevent="emit('save')">
      <div>
        <label class="label" for="ts-kind">Tipo</label>
        <SearchSelect id="ts-kind" v-model="kind" :options="kindOptions" />
      </div>
      <div>
        <label class="label" for="ts-title">Título</label>
        <input id="ts-title" v-model="title" type="text" maxlength="120" class="input" placeholder="Si lo dejas vacío, el tipo" />
      </div>
      <!-- Día, hora y minutos en una fila solo si caben: el campo de fecha no baja de unos 150 px y en un móvil estrecho
           el día va solo y debajo la hora y los minutos. -->
      <div class="@container sm:col-span-2">
        <div class="grid grid-cols-2 gap-2 @sm:grid-cols-[1fr_6rem_6rem]">
          <div class="col-span-2 @sm:col-span-1">
            <label class="label" for="ts-date">Día</label>
            <input id="ts-date" v-model="date" type="date" required class="input" />
          </div>
          <div>
            <label class="label" for="ts-time">Hora</label>
            <input id="ts-time" v-model="time" type="time" required class="input px-2" />
          </div>
          <div>
            <label class="label" for="ts-minutes">Minutos</label>
            <input
              v-if="savedWithItems"
              id="ts-minutes"
              :value="session.plannedMinutes"
              type="number"
              readonly
              tabindex="-1"
              class="input cursor-default bg-surface-2 px-2 font-semibold tabular-nums"
              title="La suma de los minutos de los ejercicios guardados"
            />
            <input v-else id="ts-minutes" v-model.number="durationMinutes" type="number" :min="catalog?.minDurationMinutes ?? 15" :max="catalog?.maxDurationMinutes ?? 300" required class="input px-2" />
          </div>
          <p class="col-span-2 text-xs text-slate-500 @sm:col-span-3">
            {{ savedWithItems ? 'La duración es la suma de los ejercicios: se cambia desde los minutos de cada uno.' : 'Sin ejercicios, pon tú los minutos. Al guardar ejercicios, la duración pasa a ser su suma.' }}
          </p>
        </div>
      </div>
      <div>
        <label class="label" for="ts-location">Lugar</label>
        <input id="ts-location" v-model="location" type="text" maxlength="150" class="input" placeholder="Campo, pabellón…" />
      </div>
      <div>
        <label class="label" for="ts-notes">Notas</label>
        <input id="ts-notes" v-model="notes" type="text" maxlength="2000" class="input" placeholder="Lo que la plantilla debe saber" />
      </div>
      <div class="flex justify-end gap-2 sm:col-span-2">
        <button type="button" class="btn-ghost" @click="emit('cancel')">Cancelar</button>
        <button type="submit" class="btn-primary" v-busy="saving" :disabled="busy">Guardar datos</button>
      </div>
    </form>
    <p v-else-if="session.notes" class="whitespace-pre-line text-sm text-slate-700">{{ session.notes }}</p>
    <p v-else class="text-sm text-slate-500">Sin notas.</p>
  </section>
</template>
