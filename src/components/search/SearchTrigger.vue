<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { useSearchStore } from '@/stores/search';

/**
 * Acceso al buscador en la cabecera: una caja donde cabe (con el dedo, de 44 px de alto) y una lupa donde no. Ctrl+F (o ⌘F), el atajo de buscar de
 * siempre, lo abre desde cualquier página en lugar de la búsqueda del navegador; «/» también, salvo escribiendo en otro campo.
 */
const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false });
const store = useSearchStore();
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  const typing = !!target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
    event.preventDefault();
    if (store.open) store.hide();
    else store.show();
  } else if (event.key === '/' && !typing && !store.open) {
    event.preventDefault();
    store.show();
  }
}

// Solo una instancia escucha el teclado (la de escritorio), aunque haya dos accesos en la cabecera.
onMounted(() => { if (!props.compact) window.addEventListener('keydown', onKey); });
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <button
    v-if="compact"
    type="button"
    class="btn-ghost px-2"
    aria-label="Buscar"
    title="Buscar"
    @click="store.show()"
  >
    <Icon icon="magnifying-glass" class="h-4 w-4" />
  </button>
  <button
    v-else
    type="button"
    class="flex h-9 w-full min-w-0 items-center gap-2 pointer-coarse:h-tap rounded-lg border border-line bg-surface-2 px-3 text-sm text-slate-500 transition hover:border-brand-400/60 hover:text-slate-700"
    :title="`Buscar (${isMac ? '⌘' : 'Ctrl'}+F)`"
    :aria-keyshortcuts="isMac ? 'Meta+F' : 'Control+F'"
    @click="store.show()"
  >
    <!-- Se ve «Buscar…» y el lector de pantalla dice «Buscar en Atilen»: el nombre empieza por lo que se ve (WCAG 2.5.3). -->
    <Icon icon="magnifying-glass" class="h-3.5 w-3.5 shrink-0" />
    <span class="min-w-0 flex-1 truncate text-left" aria-hidden="true">Buscar…</span>
    <span class="sr-only">Buscar en Atilen</span>
    <kbd class="hidden shrink-0 rounded border border-line px-1.5 font-sans text-2xs xl:inline" aria-hidden="true">{{ isMac ? '⌘' : 'Ctrl' }} F</kbd>
  </button>
</template>
