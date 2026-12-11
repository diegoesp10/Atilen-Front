<script setup lang="ts">
/**
 * El título de un panel plegable hecho botón: la flecha delante dice si está abierto (hacia abajo) o plegado (hacia la
 * derecha). Va dentro del encabezado, así que el lector de pantalla lo anuncia con su nivel y «expandido» o «contraído».
 */
defineProps<{ open: boolean; controls: string }>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
  <button
    type="button"
    class="group/collapse -ml-1 inline-flex min-w-0 max-w-full items-center gap-2 rounded-md px-1 text-left pointer-coarse:min-h-tap
      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
    :aria-expanded="open"
    :aria-controls="controls"
    :title="open ? 'Plegar' : 'Desplegar'"
    @click="emit('toggle')"
  >
    <Icon
      icon="chevron-down"
      class="h-3 w-3 shrink-0 text-slate-400 transition-transform duration-200 group-hover/collapse:text-accent-400 motion-reduce:transition-none"
      :class="open ? '' : '-rotate-90'"
    />
    <slot />
  </button>
</template>
