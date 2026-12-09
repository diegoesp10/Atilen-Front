<script setup lang="ts">
import { computed } from 'vue';

/**
 * El tablero del cuarto árbitro: la flecha verde (entra) y la roja (sale) se alternan como las luces de un cambio, y la
 * cifra son los minutos que se calcula que faltan. Sin cifra, puntos: no se sabe cuánto queda.
 */
const props = defineProps<{ minutes: number | null }>();

const label = computed(() =>
  props.minutes === null ? 'Cambio en curso' : `Cambio en curso: unos ${props.minutes} ${props.minutes === 1 ? 'minuto' : 'minutos'}`,
);
</script>

<template>
  <div role="img" :aria-label="label" class="inline-flex items-center gap-5 rounded-2xl bg-board px-6 py-5 text-on-board shadow-card ring-1 ring-line sm:gap-7 sm:px-8">
    <div class="flex flex-col items-center gap-2">
      <svg viewBox="0 0 24 16" class="board-light h-5 w-7 text-win-solid"><path fill="currentColor" d="M12 0 24 16H0z" /></svg>
      <svg viewBox="0 0 24 16" class="board-light board-light-late h-5 w-7 text-loss-solid"><path fill="currentColor" d="M0 0h24L12 16z" /></svg>
    </div>
    <div class="text-left">
      <p class="text-2xs font-semibold uppercase tracking-[0.3em] opacity-70">Cambio</p>
      <p class="mt-1 font-figures text-5xl font-bold leading-none text-gold sm:text-6xl">
        <template v-if="minutes !== null">+{{ minutes }}<span class="align-top text-3xl">′</span></template>
        <span v-else class="board-dots inline-flex gap-1.5"><span>·</span><span>·</span><span>·</span></span>
      </p>
    </div>
  </div>
</template>

<style scoped>
/* Encendidas a destiempo, de golpe y sin fundido, como las luces de un tablero. Quien pide menos movimiento las ve quietas
   (style.css). */
.board-light {
  animation: board-blink 1.6s steps(1, end) infinite;
}
.board-light-late {
  animation-delay: 0.8s;
}
.board-dots > span {
  animation: board-blink 1.2s steps(1, end) infinite;
}
.board-dots > span:nth-child(2) {
  animation-delay: 0.4s;
}
.board-dots > span:nth-child(3) {
  animation-delay: 0.8s;
}
@keyframes board-blink {
  0% { opacity: 1; }
  50% { opacity: 0.2; }
}
</style>
