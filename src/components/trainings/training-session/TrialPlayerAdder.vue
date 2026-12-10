<script setup lang="ts">
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';

// Apuntar a alguien que viene a prueba: uno nuevo por su nombre o uno que ya vino (de los que siguen a prueba y no están
// en la sesión).
defineProps<{
  candidates: SelectOption[];
  /** Hay una acción en marcha. */
  busy: boolean;
}>();
const name = defineModel<string>('name', { required: true });
const known = defineModel<string | null>('known', { required: true });
const emit = defineEmits<{ add: [known: boolean] }>();
</script>

<template>
  <div class="mt-3 rounded-lg border border-dashed border-line p-3">
    <p class="label">Viene alguien a prueba</p>
    <div class="grid gap-2 sm:grid-cols-2">
      <form class="flex gap-2" @submit.prevent="emit('add', false)">
        <input v-model="name" type="text" maxlength="150" class="input min-w-0 flex-1 px-2 py-1.5" placeholder="Nombre y apellidos" aria-label="Nombre del jugador de prueba" :disabled="busy" />
        <button type="submit" class="btn-secondary shrink-0 px-3" :disabled="busy || !name.trim()" aria-label="Apuntar al jugador de prueba nuevo"><Icon icon="plus" class="h-3.5 w-3.5" /></button>
      </form>
      <div v-if="candidates.length > 0" class="flex gap-2">
        <SearchSelect v-model="known" :options="candidates" placeholder="O uno que ya vino" class="min-w-0 flex-1" aria-label="Jugador de prueba ya conocido" :disabled="busy" />
        <button type="button" class="btn-secondary shrink-0 px-3" :disabled="busy || !known" aria-label="Apuntar al jugador de prueba elegido" @click="emit('add', true)"><Icon icon="plus" class="h-3.5 w-3.5" /></button>
      </div>
    </div>
    <p class="mt-1 text-xs text-slate-500">Sin ficha ni cuenta: solo para pasarle lista. Si le hacéis ficha, pasa a la plantilla con lo que ya tenga anotado.</p>
  </div>
</template>
