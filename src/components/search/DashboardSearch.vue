<script setup lang="ts">
import { useHandheld } from '@/composables/useHandheld';
import { useSearchStore } from '@/stores/search';

/**
 * Lupa del panel de inicio: abre el buscador de toda la app (también con Ctrl+F o «/»). El nombre sale de lo que se lee
 * («Buscar» y, para el lector de pantalla, «en Atilen»), no de un aria-label distinto: así quien la maneja con la voz la
 * encuentra diciendo lo que ve (WCAG 2.5.3). El atajo va en aria-keyshortcuts. En el móvil y la tablet no sale: el buscador
 * de la cabecera está siempre a la vista, y aquí quedaba otro igual, solo en su línea.
 */
const store = useSearchStore();
const handheld = useHandheld();
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const shortcut = isMac ? '⌘ F' : 'Ctrl F';
</script>

<template>
  <button
    v-if="!handheld"
    type="button"
    class="group inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3.5 pointer-coarse:min-h-tap text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-px hover:border-brand-400/60 hover:text-slate-900 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
    :title="`Buscar ligas, equipos, clubes, jugadores, técnicos, partidos o árbitros (${shortcut})`"
    :aria-keyshortcuts="isMac ? 'Meta+F' : 'Control+F'"
    @click="store.show()"
  >
    <span class="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm transition-transform group-hover:scale-110">
      <Icon icon="magnifying-glass" class="h-3.5 w-3.5" />
    </span>
    Buscar<span class="sr-only"> en Atilen</span>
    <kbd class="hidden rounded border border-line px-1.5 font-sans text-2xs font-medium text-slate-500 sm:inline" aria-hidden="true">{{ shortcut }}</kbd>
  </button>
</template>
