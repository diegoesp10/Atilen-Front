<script setup lang="ts">
import { ref, watch } from 'vue';
import BrandMark from '@/components/layout/BrandMark.vue';
import { useLoadingStore } from '@/stores/loading';

// Barra fina en lo alto de la página y una etiqueta con lo que se está cargando («Cargando la jornada…»,
// «Guardando el acta…»), mientras haya peticiones o cambios de página en curso. Aparece con un pequeño retraso
// para que las respuestas instantáneas no parpadeen.
const loading = useLoadingStore();
const visible = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => loading.active,
  (active) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { visible.value = active; }, active ? 150 : 250);
  },
  { immediate: true },
);
</script>

<template>
  <!-- Capas: el aviso de abajo va con la cabecera (z-45), por debajo de las ventanas (z-50), que en el móvil salen
       como hoja desde abajo y tienen sus botones ahí; la raya de arriba, por encima de todo. -->
  <div class="pointer-events-none fixed inset-x-0 top-0 z-[60]" aria-hidden="true">
    <Transition name="fade">
      <div v-if="visible" class="loading-bar h-[3px] w-full" />
    </Transition>
  </div>
  <Transition name="chip">
    <div
      v-if="visible && loading.current"
      class="pointer-events-none fixed right-4 z-45 flex items-center gap-2.5 rounded-full border border-line bg-surface/95 py-1.5 pl-1.5 pr-3.5 text-xs font-medium text-slate-700 shadow-card backdrop-blur"
      style="bottom: calc(1rem + var(--upload-dock-offset, 0px))"
      role="status"
      aria-live="polite"
    >
      <BrandMark :size="22" animated />
      <span>{{ loading.current }}…</span>
      <span v-if="loading.pending > 1" class="rounded-full bg-brand-500/15 px-1.5 font-display text-2xs font-bold text-brand-500">+{{ loading.pending - 1 }}</span>
    </div>
  </Transition>
</template>

<style scoped>
/* Un carril tenue de lado a lado y, por él, un destello con brillo que lo cruza una vez por respiración (2,4 s, como el
   anillo: --loader-breath y --loader-ease, en style.css): arranca despacio, coge velocidad a mitad y frena al salir, a
   la vez que se enciende y se apaga. Se mueve con transform, que el navegador anima sin repintar la página. */
.loading-bar {
  position: relative;
  overflow: hidden;
  background: color-mix(in srgb, var(--t-brand-400) 16%, transparent);
}
.loading-bar::before {
  content: '';
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 45%;
  border-radius: 9999px;
  background: linear-gradient(90deg, transparent 0%, var(--t-brand-400) 35%, var(--t-accent-400, var(--t-brand-500)) 65%, transparent 100%);
  box-shadow: 0 0 10px color-mix(in srgb, var(--t-brand-400) 55%, transparent);
  animation: loading-glide var(--loader-breath) var(--loader-ease) infinite;
}
@keyframes loading-glide {
  0% { transform: translateX(-100%); opacity: 0.35; }
  50% { opacity: 1; }
  100% { transform: translateX(225%); opacity: 0.35; }
}
.fade-enter-active,
.fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from,
.fade-leave-to { opacity: 0; }
.chip-enter-active,
.chip-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.chip-enter-from,
.chip-leave-to { opacity: 0; transform: translateY(6px); }
</style>
