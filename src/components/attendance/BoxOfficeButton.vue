<script setup lang="ts">
/**
 * Un botón de la puerta: cada toque, una persona que entra. Lleva el nombre de la entrada, su precio y las que van; `free`,
 * el de quien entra sin entrada. El nombre para el lector de pantalla sale de lo que se ve, completado con texto oculto: así
 * también responde a la voz por lo que pone. `flash` cambia con cada toque y lanza el «+1» que sube y se desvanece.
 *
 * Va dentro de un contenedor (`@container`): en los muy estrechos la letra baja y el «+1» se esconde, porque el botón es
 * la tarjeta entera.
 */
withDefaults(defineProps<{ name: string; detail: string; count: string; free?: boolean; flash?: number }>(), { free: false, flash: 0 });
</script>

<template>
  <button
    type="button"
    class="relative flex min-h-28 min-w-0 flex-col justify-between overflow-hidden rounded-2xl border-2 p-2 text-left transition duration-100 select-none hover:border-brand-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.97] active:border-action @[19rem]:p-3 sm:p-4"
    :class="free ? 'border-dashed border-slate-300 bg-surface-2' : 'border-line bg-surface shadow-card'"
  >
    <span class="min-w-0">
      <span class="sr-only">{{ free ? 'Entra una persona' : 'Entra una persona con entrada' }}</span>
      <span class="block break-words text-sm font-semibold leading-tight text-slate-900 hyphens-auto @[19rem]:text-base">{{ name }}</span>
      <span class="mt-0.5 block text-xs tabular-nums text-slate-500">{{ detail }}</span>
    </span>
    <!-- Si la cifra y el «+1» no caben en una línea, sube el «+1»: las cifras de los botones quedan siempre a la misma altura. -->
    <span class="mt-3 flex flex-wrap-reverse items-start gap-x-2 gap-y-1">
      <span class="sr-only">Lleva</span>
      <span class="font-figures text-3xl font-extrabold leading-none tabular-nums text-slate-900 @[17rem]:text-4xl">{{ count }}</span>
      <span class="ml-auto hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold @[17rem]:inline-flex" :class="free ? 'bg-slate-700 text-surface' : 'bg-action text-white'" aria-hidden="true">
        <Icon icon="plus" class="h-2.5 w-2.5" />1
      </span>
    </span>
    <span v-if="flash" :key="flash" class="box-office-plus pointer-events-none absolute right-4 top-9 font-figures text-xl font-extrabold text-success" aria-hidden="true">+1</span>
  </button>
</template>

<style scoped>
@keyframes box-office-plus {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(-1.75rem);
  }
}
.box-office-plus {
  animation: box-office-plus 650ms ease-out forwards;
}
@media (prefers-reduced-motion: reduce) {
  .box-office-plus {
    animation: none;
    opacity: 0;
  }
}
</style>
