<script setup lang="ts">
import { useId } from 'vue';

/**
 * Lo que se puede hacer con una entrada de los catálogos de lesiones (un tipo, un sitio del cuerpo): editarla, retirarla o
 * volver a ofrecerla, y borrarla si nadie la usa. `blocked` dice por qué no se puede borrar.
 */
defineProps<{ busy: boolean; active: boolean; blocked?: string }>();
const emit = defineEmits<{ edit: []; toggle: []; remove: [] }>();
const reasonId = useId();
</script>

<template>
  <!-- En la tabla, en una línea a la derecha; en la ficha, a la izquierda y las que no quepan bajan. -->
  <div class="flex justify-end gap-1 group-data-[stacked]/table:flex-wrap group-data-[stacked]/table:justify-start">
    <button type="button" class="btn-ghost text-xs" :disabled="busy" @click="emit('edit')">Editar</button>
    <button type="button" class="btn-ghost text-xs" :disabled="busy" @click="emit('toggle')">{{ active ? 'Retirar' : 'Volver a ofrecer' }}</button>
    <span class="inline-block" :title="blocked">
      <button type="button" class="btn-ghost-danger text-xs" :disabled="busy || !!blocked" :aria-describedby="blocked ? reasonId : undefined" @click="emit('remove')">Borrar</button>
      <span v-if="blocked" :id="reasonId" class="sr-only">{{ blocked }}</span>
    </span>
  </div>
</template>
