<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import { useResizeObserver } from '@vueuse/core';

/**
 * Un texto en una sola línea que nunca se parte: si a su tamaño no cabe en el ancho de la caja, la letra se encoge lo
 * justo (hasta `min`, en rem) para que quepa entero, como el email del menú de la cuenta. Si ni así cabe, se corta con
 * «…» y el texto entero queda en el título. El tamaño de partida es el de la caja (text-xs, text-sm…), que también fija
 * el alto de la línea: encogerse no mueve lo de alrededor. El mínimo por defecto es el de text-2xs (--text-2xs en
 * style.css), la letra más pequeña de la app; en rem para que siga a la letra que elija quien la usa.
 */
const props = withDefaults(defineProps<{ text: string; min?: number }>(), { min: 0.6875 });

const box = ref<HTMLElement | null>(null);
const inner = ref<HTMLElement | null>(null);
// Tamaño de la letra en px; null = el de la caja.
const size = ref<number | null>(null);
const clipped = ref(false);

function fit() {
  if (!box.value || !inner.value) return;
  const base = parseFloat(getComputedStyle(box.value).fontSize);
  const available = box.value.clientWidth;
  // El ancho de una línea es proporcional al tamaño de la letra: el que tendría a su tamaño, a partir del que tiene ahora.
  // Del rectángulo del texto, que en línea (lo que deja poner «…») no tiene scrollWidth.
  const natural = inner.value.getBoundingClientRect().width * (base / (size.value ?? base));
  if (!available || natural <= available) {
    size.value = null;
    clipped.value = false;
    return;
  }
  const min = props.min * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  const fitting = Math.floor(((base * available) / natural) * 10) / 10;
  size.value = Math.max(min, fitting);
  clipped.value = fitting < min;
}

useResizeObserver(box, fit);
watch(() => props.text, () => nextTick(fit));
onMounted(() => {
  fit();
  // Con la letra de la web aún cargando, lo medido es de la de respaldo.
  void document.fonts?.ready.then(fit);
});
</script>

<template>
  <span ref="box" class="block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap" :title="clipped ? text : undefined">
    <span ref="inner" :style="size ? { fontSize: `${size}px` } : undefined">{{ text }}</span>
  </span>
</template>
