<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';

/**
 * El cuerpo de un panel plegable: se cierra y se abre deslizando su alto (filas de rejilla de 0fr a 1fr, sin medir nada).
 * Plegado queda inerte (ni foco ni lector de pantalla) y, al terminar de plegarse, invisible (tampoco lo encuentra el
 * «Buscar» del navegador). Abierto y quieto deja de recortar, para que no se corten los anillos de foco ni las sombras.
 * Las clases que reciba van al contenido, dentro de lo que se pliega: así su margen o su relleno desaparecen con él. Sin
 * `collapsible`, solo el contenido.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<{ open?: boolean; id?: string; collapsible?: boolean }>(), { open: true, id: undefined, collapsible: true });

// Lo que dura el deslizamiento (duration-200) y un margen: con movimiento reducido no hay transición que esperar.
// `settled`: ya quieto en su estado (abierto o plegado).
const SETTLE_MS = 260;
const settled = ref(true);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.open,
  () => {
    clearTimeout(timer);
    settled.value = false;
    timer = setTimeout(() => (settled.value = true), SETTLE_MS);
  },
);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div v-if="!collapsible" v-bind="$attrs"><slot /></div>
  <div
    v-else
    :id="id"
    class="grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none"
    :class="open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
    :data-open="open"
  >
    <!-- flow-root: el margen del contenido se queda dentro, recorte o no (si no, saltaría al terminar de abrirse). min-w-0:
         sin él, la rejilla se ensancha a lo más ancho de dentro (una tabla con su scroll) y la página se sale. -->
    <div class="min-h-0 min-w-0 flow-root" :class="[open && settled ? '' : 'overflow-hidden', !open && settled ? 'invisible' : '']" :inert="!open || undefined">
      <div v-bind="$attrs"><slot /></div>
    </div>
  </div>
</template>
