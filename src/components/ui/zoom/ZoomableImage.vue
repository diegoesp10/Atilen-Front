<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import ImageViewer from './ImageViewer.vue';
import { type ZoomKind, type ZoomMode, zoomModeFor, zoomTexts } from './zoom';

/**
 * Una foto o un escudo que se ve en grande al pulsarlo: con el ratón, con el dedo o, con el foco, con Enter o espacio.
 * Abre ImageViewer con `src`, la imagen más grande que haya (el escudo original, no la miniatura que se pinta). Es la
 * caja de TeamCrest, PlayerAvatar y la foto grande de PlayerHeroCard, así que vale en toda la app sin repetir nada.
 *
 * Sin `src` (las iniciales o el escudo genérico) o con `zoomable` en false (los selectores, donde pulsar la imagen
 * elige) es una caja como otra cualquiera. Dentro de un enlace o de una fila que se pulsa, ampliar no sigue el enlace ni
 * hace lo de la fila; dentro de un botón solo se amplía con el ratón o el dedo, y dentro de algo que se elige (una
 * opción, una pestaña) no se amplía: ver `zoomModeFor`.
 */
const props = withDefaults(
  defineProps<{
    src?: string | null;
    kind: ZoomKind;
    /** De quién es: va debajo de la imagen y en los textos del lector de pantalla. */
    name: string;
    zoomable?: boolean;
  }>(),
  { src: null, zoomable: true },
);

const el = ref<HTMLElement | null>(null);
const place = ref<ZoomMode>('button');
onMounted(() => {
  place.value = zoomModeFor(el.value);
});

const mode = computed<ZoomMode>(() => (props.zoomable && props.src ? place.value : 'off'));
const texts = computed(() => zoomTexts(props.kind, props.name));
const open = ref(false);

function show(event: Event) {
  event.preventDefault();
  event.stopPropagation();
  open.value = true;
}

function onClick(event: MouseEvent) {
  if (mode.value === 'off') return;
  // Con Ctrl, Mayúsculas o Cmd, el enlace de alrededor se abre como siempre (en otra pestaña o ventana).
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  show(event);
}

// Como un botón de verdad: Enter amplía al bajar la tecla y el espacio al soltarla (si abriera al bajarla, la tecla se
// soltaría ya sobre la equis del visor y lo cerraría). Ninguna de las dos sigue el enlace de alrededor ni baja la página.
function onKeydown(event: KeyboardEvent) {
  if (mode.value !== 'button') return;
  if (event.key === 'Enter') show(event);
  else if (event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
  }
}

function onKeyup(event: KeyboardEvent) {
  if (mode.value === 'button' && event.key === ' ') show(event);
}

defineExpose({ el });
</script>

<template>
  <span
    ref="el"
    :role="mode === 'button' ? 'button' : undefined"
    :tabindex="mode === 'button' ? 0 : undefined"
    :aria-label="mode === 'button' ? texts.trigger : undefined"
    :aria-haspopup="mode === 'button' ? 'dialog' : undefined"
    :data-zoom="mode"
    :class="{ 'zoomable cursor-zoom-in': mode !== 'off', 'tap-target': mode === 'button' }"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <slot />
    <ImageViewer v-if="open && src" :src="src" :label="texts.dialog" :caption="name" @close="open = false" />
  </span>
</template>

<style scoped>
.zoomable[role="button"] {
  outline: none;
}
.zoomable[role="button"]:focus-visible {
  outline: 2px solid var(--t-brand-400);
  outline-offset: 2px;
}
</style>
