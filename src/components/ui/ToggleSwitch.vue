<script setup lang="ts">
import { useId } from 'vue';

/**
 * Interruptor de sí o no (role="switch") con su nombre al lado, que también lo cambia al pulsarlo. El nombre dice qué
 * pasa con él encendido; lo que haga falta explicar va en el hueco (una «i», el estado en corto).
 */
const model = defineModel<boolean>({ required: true });
defineProps<{ label: string; disabled?: boolean }>();
const labelId = `switch-${useId()}`;
</script>

<template>
  <div class="flex items-start gap-3" :class="{ 'opacity-60': disabled }">
    <button
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-labelledby="labelId"
      :disabled="disabled"
      class="tap-target relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      :class="model ? 'bg-action' : 'bg-surface-3'"
      @click="model = !model"
    >
      <span class="inline-block h-5 w-5 rounded-full bg-white shadow transition" :class="model ? 'translate-x-5' : 'translate-x-0.5'" />
    </button>
    <div class="min-w-0 text-sm">
      <span :id="labelId" class="font-semibold text-slate-900" :class="{ 'cursor-pointer': !disabled }" @click="disabled || (model = !model)">{{ label }}</span>
      <slot />
    </div>
  </div>
</template>
