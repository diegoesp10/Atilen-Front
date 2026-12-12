<script setup lang="ts">
import { computed } from 'vue';

// Huecos: `leading` va delante del título y del subtítulo, que se alinean a su lado (el escudo de la ficha del equipo);
// `title-badge`, pegado a la última palabra del título; `actions`, a la derecha, o debajo y a todo el ancho en el móvil (si
// no pinta nada, su línea tampoco ocupa).
// Con `leading` la fila se centra en vertical (las acciones, a media altura del escudo); sin él, al pie del subtítulo.
// En el móvil el escudo va arriba, a la altura del nombre: un subtítulo largo ocupa allí varias líneas y, centrado,
// lo dejaba junto al subtítulo en vez de junto al nombre.
const props = defineProps<{ title: string; subtitle?: string }>();

// Lo que va pegado al título (la insignia de club verificado) se une a su última palabra: si el título parte línea, la
// insignia baja con ella y nunca se queda sola en otra.
const lastSpace = computed(() => props.title.trimEnd().lastIndexOf(' '));
const titleHead = computed(() => (lastSpace.value < 0 ? '' : props.title.slice(0, lastSpace.value + 1)));
const titleTail = computed(() => (lastSpace.value < 0 ? props.title.trimEnd() : props.title.slice(lastSpace.value + 1).trimEnd()));
</script>

<template>
  <div class="mb-8 flex flex-wrap justify-between gap-4" :class="$slots.leading ? 'items-center' : 'items-end'">
    <div class="flex min-w-0 items-start gap-3 sm:items-center sm:gap-5">
      <slot name="leading" />
      <div class="min-w-0">
        <h1 class="break-words text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          <template v-if="$slots['title-badge']">{{ titleHead }}<span class="whitespace-nowrap">{{ titleTail }}<span class="ml-2 inline-flex align-[-0.05em]"><slot name="title-badge" /></span></span></template>
          <template v-else>{{ title }}</template>
        </h1>
        <p v-if="subtitle" class="mt-1.5 max-w-2xl text-sm text-slate-500">{{ subtitle }}</p>
      </div>
    </div>
    <div v-if="$slots.actions" class="flex w-full flex-wrap items-center gap-2 empty:hidden sm:w-auto sm:max-w-full">
      <slot name="actions" />
    </div>
  </div>
</template>
