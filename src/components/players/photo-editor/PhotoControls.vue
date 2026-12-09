<script setup lang="ts">
import { computed } from 'vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import { MAX_ROTATION, MAX_ZOOM, MIN_ZOOM, type Shape, type Tool } from './photoEditor';

/**
 * Los mandos del editor de la foto, junto al lienzo: herramienta, forma del retoque, quitar el fondo, pincel, tamaño y
 * giro, con la ayuda de la herramienta elegida y el aviso del recorte.
 */
const props = defineProps<{
  tool: Tool;
  shape: Shape;
  removeBackground: boolean;
  notice: string | null;
  /** Tamaño respecto al encuadre automático (1 = 100 %). */
  zoom: number;
  rotation: number;
}>();
const brush = defineModel<number>('brush', { required: true });
const emit = defineEmits<{ tool: [tool: Tool]; shape: [shape: Shape]; 'remove-background': [value: boolean]; zoom: [value: number]; rotation: [value: number] }>();

const tools: ChoiceOption<Tool>[] = [
  { value: 'move', label: 'Mover', icon: 'up-down-left-right' },
  { value: 'erase', label: 'Borrar', icon: 'eraser' },
  { value: 'restore', label: 'Recuperar', icon: 'paintbrush' },
  { value: 'people', label: 'Personas', icon: 'user-check' },
];
const shapes: ChoiceOption<Shape>[] = [
  { value: 'brush', label: 'Pincel', icon: 'brush' },
  { value: 'lasso', label: 'Lazo', icon: 'draw-polygon' },
];

const brushTool = computed(() => props.tool === 'erase' || props.tool === 'restore');
const help = computed(() => {
  if (props.tool === 'move') return 'Arrastra la foto para colocarla. Con la rueda del ratón o pellizcando con dos dedos cambias el tamaño.';
  if (props.tool === 'people') {
    return 'Toca a cada persona para dejarla o quitarla de tu foto; las que no salen se ven en tenue. Con el ratón encima, en verde la que se añade y en rojo la que se quita.';
  }
  if (props.shape === 'lasso') {
    return props.tool === 'erase'
      ? 'Rodea con el ratón o el dedo lo que sobra (alguien pegado a ti, un trozo de fondo) y suelta: se quita todo lo de dentro.'
      : 'Rodea con el ratón o el dedo lo que el recorte se comió y suelta: vuelve todo lo de dentro.';
  }
  return props.tool === 'erase'
    ? 'Pasa el pincel por lo que sobra. Lo que quitas se queda en tenue por si quieres recuperarlo.'
    : 'Pasa el pincel por lo que el recorte se comió (pelo, hombros, manos): lo que está en tenue vuelve a la foto.';
});
</script>

<template>
  <div class="min-w-0 space-y-4">
    <div>
      <ChoiceToggle :model-value="tool" :options="tools" label="Herramienta" @update:model-value="(value) => emit('tool', value)" />
    </div>
    <div v-if="brushTool && removeBackground">
      <ChoiceToggle :model-value="shape" :options="shapes" label="Forma del retoque" size="xs" @update:model-value="(value) => emit('shape', value)" />
    </div>
    <p class="text-xs text-slate-500">{{ help }}</p>
    <p v-if="notice" class="rounded-lg bg-surface-2 px-3 py-2 text-xs text-slate-600">{{ notice }}</p>
    <label class="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input :checked="removeBackground" type="checkbox" class="h-4 w-4 cursor-pointer accent-brand-500" @change="emit('remove-background', ($event.target as HTMLInputElement).checked)" />
      Quitar el fondo
    </label>
    <div v-if="brushTool && removeBackground && shape === 'brush'">
      <label class="label" for="photo-brush">Pincel</label>
      <input id="photo-brush" v-model.number="brush" type="range" min="6" max="90" step="1" class="w-full cursor-pointer accent-brand-500" />
    </div>
    <div>
      <label class="label" for="photo-zoom">Tamaño · {{ Math.round(zoom * 100) }} %</label>
      <input
        id="photo-zoom"
        type="range"
        :min="MIN_ZOOM"
        :max="MAX_ZOOM"
        step="0.01"
        :value="zoom"
        class="w-full cursor-pointer accent-brand-500"
        @input="emit('zoom', Number(($event.target as HTMLInputElement).value))"
      />
    </div>
    <div>
      <label class="label" for="photo-rotation">Giro · {{ Math.round(rotation) }}°</label>
      <input
        id="photo-rotation"
        type="range"
        :min="-MAX_ROTATION"
        :max="MAX_ROTATION"
        step="0.5"
        :value="rotation"
        class="w-full cursor-pointer accent-brand-500"
        @input="emit('rotation', Number(($event.target as HTMLInputElement).value))"
      />
    </div>
    <p class="text-xs text-slate-500">
      Encuádrate de cintura para arriba, con la cabeza cerca del borde de arriba, como en las fichas de los profesionales.
      <span class="hidden sm:inline">Ctrl+Z deshace y los corchetes [ ] cambian el tamaño del pincel.</span>
    </p>
  </div>
</template>
