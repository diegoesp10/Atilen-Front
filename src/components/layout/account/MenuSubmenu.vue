<script setup lang="ts" generic="V extends string">
import { computed, nextTick, ref, useId } from 'vue';
import type { ChoiceOption } from '@/components/ui/choice';
import { focusMenuLevel } from './menuKeys';

// Una opción del menú de la cuenta que despliega una lista para elegir una (Apariencia, Idioma), con la marcada a la
// derecha. En el desplegable de la cabecera la lista sale al lado, hacia la izquierda: se abre al pasar el ratón, al
// pulsar o con la flecha derecha, y se cierra con la izquierda o Escape. En el menú ☰ (inline) se abre debajo, con el
// valor elegido a la vista. Elegir no cierra el menú: el cambio se ve al momento y se puede probar otro.
const props = defineProps<{
  label: string;
  options: readonly ChoiceOption<V>[];
  modelValue: V;
  open: boolean;
  inline?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: V]; 'update:open': [open: boolean] }>();

const listId = useId();
const trigger = ref<HTMLButtonElement | null>(null);
const list = ref<HTMLElement | null>(null);
const currentLabel = computed(() => props.options.find((option) => option.value === props.modelValue)?.label ?? '');

async function show(focus: boolean) {
  emit('update:open', true);
  if (!focus) return;
  await nextTick();
  focusMenuLevel(list.value);
}

function hide() {
  emit('update:open', false);
  trigger.value?.focus();
}

// Un clic de teclado (Enter o espacio) llega con detail 0: entonces el foco pasa a la lista.
function onTriggerClick(event: MouseEvent) {
  if (props.inline) emit('update:open', !props.open);
  else void show(event.detail === 0);
}

function onHover(inside: boolean) {
  if (!props.inline) emit('update:open', inside);
}

// Al lado, la flecha izquierda y Escape vuelven a la opción del menú sin cerrarlo entero.
function onListKeydown(event: KeyboardEvent) {
  if (props.inline || (event.key !== 'ArrowLeft' && event.key !== 'Escape')) return;
  event.preventDefault();
  event.stopPropagation();
  hide();
}
</script>

<template>
  <div class="relative" @mouseenter="onHover(true)" @mouseleave="onHover(false)">
    <button
      ref="trigger"
      type="button"
      data-menu-item
      class="menu-item"
      :class="open && !inline ? 'bg-surface-2 text-slate-900' : ''"
      :role="inline ? undefined : 'menuitem'"
      :aria-haspopup="inline ? undefined : 'menu'"
      :aria-expanded="open"
      :aria-controls="open ? listId : undefined"
      @click="onTriggerClick"
      @keydown.right.prevent="!inline && show(true)"
    >
      <span class="min-w-0 flex-1">{{ label }}</span>
      <span v-if="inline" class="shrink-0 text-xs text-slate-500">{{ currentLabel }}</span>
      <Icon icon="chevron-right" class="h-3 w-3 shrink-0 text-slate-500 transition-transform" :class="inline && open ? 'rotate-90' : ''" />
    </button>

    <!-- Al lado: el relleno derecho hace de puente entre el menú y la lista, para que el ratón no la cierre al cruzar. -->
    <div
      v-if="open"
      :class="inline ? 'pl-3' : 'absolute right-full top-0 z-10 pr-2'"
      @keydown="onListKeydown"
    >
      <div
        :id="listId"
        ref="list"
        data-menu-level
        :role="inline ? 'radiogroup' : 'menu'"
        :aria-label="label"
        :class="inline ? '' : 'menu-panel w-52'"
      >
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          data-menu-item
          class="menu-item"
          :role="inline ? 'radio' : 'menuitemradio'"
          :aria-checked="option.value === modelValue"
          @click="emit('update:modelValue', option.value)"
        >
          <span class="min-w-0 flex-1">{{ option.label }}</span>
          <Icon v-if="option.value === modelValue" icon="check" class="h-3.5 w-3.5 shrink-0 text-brand-500" />
        </button>
      </div>
    </div>
  </div>
</template>
