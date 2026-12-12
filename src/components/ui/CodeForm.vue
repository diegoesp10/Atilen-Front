<script setup lang="ts">
import { computed } from 'vue';

/**
 * El código que le han dado a alguien (la invitación del jugador, el nombramiento del técnico, un pase) y el botón para
 * usarlo, con su texto en el contenido. En el móvil van uno debajo del otro, a todo el ancho. Se escribe siempre en
 * mayúsculas y, hasta que tiene `minlength` letras, no se puede mandar.
 */
const props = withDefaults(
  defineProps<{ id: string; label: string; placeholder: string; minlength: number; maxlength: number; busy?: boolean; disabled?: boolean }>(),
  { busy: false, disabled: false },
);
const emit = defineEmits<{ submit: [] }>();
const code = defineModel<string>({ required: true, set: (value) => value.toUpperCase() });

const ready = computed(() => !props.busy && !props.disabled && code.value.trim().length >= props.minlength);
</script>

<template>
  <form class="flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="emit('submit')">
    <div class="min-w-0 sm:flex-1">
      <label class="label" :for="id">{{ label }}</label>
      <input
        :id="id"
        v-model="code"
        type="text"
        required
        :maxlength="maxlength"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        enterkeyhint="go"
        :placeholder="placeholder"
        class="input font-mono uppercase tracking-widest"
        :disabled="disabled"
      />
    </div>
    <button v-busy="busy" type="submit" class="btn-primary" :disabled="!ready"><slot /></button>
  </form>
</template>
