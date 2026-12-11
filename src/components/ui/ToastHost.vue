<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import ToastItem from '@/components/ui/ToastItem.vue';
import { popoverZIndex } from '@/composables/useModalStack';
import { dismissToast, toasts, type Toast } from '@/composables/useToast';
import { useToastTopTaken } from '@/composables/useToastPlacement';
import { useConsentStore } from '@/stores/consent';

/**
 * La pila de avisos flotantes de toda la app (se monta una vez, en AppShell): arriba a la izquierda, justo bajo la
 * cabecera (h-16) y alineada con su contenido, y a lo ancho en el móvil; por encima de las ventanas abiertas (un aviso
 * puede salir desde una). El más nuevo, arriba, el más cerca de la esquina.
 *
 * En el móvil, con la campanita abierta (que se abre ahí mismo, a lo ancho), salen abajo para no taparla, el más nuevo
 * abajo, por encima del panel de la subida y del aviso de cookies. Una vez abajo se quedan abajo hasta que no queda
 * ninguno: un aviso a la vista no salta de un borde a otro al cerrar la campanita.
 *
 * Lectores de pantalla: la lista se puede recorrer (con sus botones de cerrar), pero lo que se anuncia va por dos zonas
 * vivas fijas, una cortés para las confirmaciones y otra urgente para avisos y errores. Así cada aviso se lee una sola vez,
 * en el momento, aunque la lista cambie.
 */
const politeText = ref('');
const urgentText = ref('');
let lastAnnouncedId = 0;

const spoken = (list: Toast[]) => list.map((t) => [t.title, t.message].filter(Boolean).join('. ')).join(' ');

watch(
  () => toasts.map((t) => t.id),
  async () => {
    const fresh = toasts.filter((t) => t.id > lastAnnouncedId);
    if (fresh.length === 0) return;
    lastAnnouncedId = fresh[fresh.length - 1]!.id;
    const urgent = fresh.filter((t) => t.kind === 'warning' || t.kind === 'error');
    const calm = fresh.filter((t) => t.kind === 'success' || t.kind === 'info');
    // Se vacían y se vuelven a llenar: el mismo texto otra vez (pedirlo dos veces) también se anuncia.
    politeText.value = '';
    urgentText.value = '';
    await nextTick();
    if (calm.length) politeText.value = spoken(calm);
    if (urgent.length) urgentText.value = spoken(urgent);
  },
);

const consent = useConsentStore();
const topTaken = useToastTopTaken();
const atBottom = ref(false);
watch(
  [topTaken, () => toasts.length],
  ([taken, count]) => {
    if (taken) atBottom.value = true;
    else if (count === 0) atBottom.value = false;
  },
  { immediate: true },
);

// El más nuevo, el más cerca del borde: arriba la pila crece hacia abajo; abajo, hacia arriba.
const ordered = computed(() => (atBottom.value ? [...toasts] : [...toasts].reverse()));

// Abajo es solo en el móvil: desde sm vuelve arriba aunque la ventana se ensanche con avisos a la vista.
const edge = computed(() => {
  if (!atBottom.value) return 'top-[calc(4.5rem+var(--safe-top))]';
  return consent.bannerVisible
    ? 'bottom-[calc(var(--cookie-panel-h,0px)+var(--upload-dock-offset,0px)+1rem+var(--bottom-inset))] sm:bottom-auto sm:top-[calc(4.5rem+var(--safe-top))]'
    : 'bottom-[calc(var(--upload-dock-offset,0px)+0.5rem+var(--bottom-inset))] sm:bottom-auto sm:top-[calc(4.5rem+var(--safe-top))]';
});
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-2 sm:inset-x-auto sm:left-6 sm:w-[24rem] sm:max-w-[calc(100vw-3rem)] lg:left-10"
      :class="edge"
      :data-edge="atBottom ? 'bottom' : 'top'"
      :style="{ zIndex: popoverZIndex + 1 }"
      data-testid="toast-host"
      data-toast-host
    >
      <!-- En bloque, no en flex: el que se va (absoluto) se queda donde estaba mientras se apaga. -->
      <TransitionGroup tag="ol" name="toast" class="relative" aria-label="Notificaciones">
        <ToastItem v-for="item in ordered" :key="item.id" :toast="item" class="pointer-events-auto mt-2 first:mt-0" @dismiss="dismissToast" />
      </TransitionGroup>
    </div>
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ politeText }}</div>
    <div class="sr-only" role="alert" aria-live="assertive" aria-atomic="true">{{ urgentText }}</div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.toast-move {
  transition: transform 0.2s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(-0.5rem) scale(0.98);
}
[data-edge='bottom'] .toast-enter-from {
  transform: translateY(0.5rem) scale(0.98);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(-1rem);
}
/* El que se va deja de ocupar sitio al momento: los de debajo suben con su transición en vez de saltar. */
.toast-leave-active {
  position: absolute;
  inset-inline: 0;
}
</style>
