<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useDocumentVisibility, useIntervalFn } from '@vueuse/core';
import BrandMark from '@/components/layout/BrandMark.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SubstitutionBoard from '@/components/status/SubstitutionBoard.vue';
import { agoLabel, CHECK_EVERY_MS, countdown, expectedEnd, progressOf, reloadInto, returnPath } from '@/components/status/updating';
import { useAppStatusStore } from '@/stores/appStatus';

/**
 * «Atilen se está actualizando»: mientras se publica una versión nueva, todas las rutas llevan aquí (router/updatingGuard.ts).
 * No es la página de error: nada ha fallado. Cuenta lo que se calcula que falta, vuelve a preguntar sola y, cuando acaba,
 * recarga la web entera (para estrenar la versión nueva) en la página a la que se iba.
 */
const status = useAppStatusStore();
const route = useRoute();
// La hora, al segundo, para la cuenta atrás.
const now = ref(Date.now());
useIntervalFn(() => {
  now.value = Date.now();
}, 1000);
const visibility = useDocumentVisibility();

const checking = ref(false);
const stillUpdating = ref(false);

const remainingMs = computed(() => {
  const end = expectedEnd(status.status);
  return end === null ? null : end - now.value;
});
const minutesLeft = computed(() => (remainingMs.value === null ? null : Math.max(1, Math.ceil(remainingMs.value / 60_000))));
const progress = computed(() => progressOf(status.status, now.value));
const retryLabel = computed(() => {
  if (remainingMs.value === null) return 'Vuelve a intentarlo en unos minutos';
  return remainingMs.value > 0 ? `Vuelve a intentarlo en ${countdown(remainingMs.value)}` : 'Está a punto de acabar';
});
const checkedLabel = computed(() =>
  checking.value || status.checkedAt === null ? 'Comprobando…' : `Comprobado ${agoLabel(status.checkedAt, now.value)}`,
);

async function verify(manual = false) {
  if (checking.value) return;
  checking.value = true;
  try {
    const updating = await status.check();
    if (updating === false) reloadInto(returnPath(route.query.volver));
    else stillUpdating.value = manual;
  } finally {
    checking.value = false;
  }
}

onMounted(() => void verify());
useIntervalFn(() => void verify(), CHECK_EVERY_MS);
// Al llegar al tiempo previsto, y al volver a la pestaña, se pregunta sin esperar a la siguiente vuelta.
watch(
  () => remainingMs.value !== null && remainingMs.value <= 0,
  (due) => {
    if (due) void verify();
  },
);
watch(visibility, (state) => {
  if (state === 'visible') void verify();
});
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center px-4 py-10">
    <section class="flex w-full max-w-lg flex-col items-center text-center" aria-labelledby="updating-title">
      <BrandMark :size="48" />
      <SubstitutionBoard :minutes="minutesLeft" class="mt-8" />

      <p class="eyebrow mt-10">Publicando una versión nueva</p>
      <div class="mt-2 flex items-center justify-center gap-2">
        <h1 id="updating-title" class="min-w-0 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Atilen se está actualizando</h1>
        <InfoTip label="Qué está pasando">
          Estamos cambiando Atilen por su versión nueva y durante unos minutos no se puede usar. No se pierde nada de lo que
          tenías: esta página vuelve a comprobarlo sola y, cuando acabe, te lleva a donde ibas.
        </InfoTip>
      </div>

      <div class="mt-8 w-full max-w-sm">
        <div
          class="h-2 overflow-hidden rounded-full bg-surface-3"
          role="progressbar"
          aria-label="Lo que lleva la actualización"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progress === null ? undefined : Math.round(progress * 100)"
        >
          <div v-if="progress !== null" class="h-full rounded-full bg-action transition-[width] duration-1000 ease-linear" :style="{ width: `${progress * 100}%` }" />
          <div v-else class="updating-sweep h-full w-1/3 rounded-full bg-action" />
        </div>
        <p class="mt-4 font-figures text-base font-semibold text-slate-900" aria-live="polite">{{ retryLabel }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ checkedLabel }} · se vuelve a comprobar solo</p>
      </div>

      <button type="button" class="btn-primary mt-8" v-busy="checking" :disabled="checking" @click="verify(true)">
        <Icon icon="rotate-right" class="mr-2 h-3.5 w-3.5" />Probar ahora
      </button>
      <p v-if="stillUpdating && !checking" class="mt-3 text-xs text-slate-500" role="status">Todavía no ha acabado. En cuanto acabe, entras solo.</p>
    </section>
  </main>
</template>

<style scoped>
/* Sin saber cuánto falta, la barra va y viene; quien pide menos movimiento la ve quieta (style.css). */
.updating-sweep {
  animation: updating-sweep 1.8s ease-in-out infinite;
}
@keyframes updating-sweep {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(300%); }
}
</style>
