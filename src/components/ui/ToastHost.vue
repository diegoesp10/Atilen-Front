<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import ToastItem from '@/components/ui/ToastItem.vue';
import { popoverZIndex } from '@/composables/useModalStack';
import { dismissToast, toasts, type Toast } from '@/composables/useToast';

/**
 * La pila de avisos flotantes de toda la app (se monta una vez, en AppShell): arriba a la izquierda, justo bajo la
 * cabecera (h-16) y alineada con su contenido, y a lo ancho en el móvil; por encima de las ventanas abiertas (un aviso
 * puede salir desde una). El más nuevo, arriba, el más cerca de la esquina.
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

// El más nuevo, el primero: la pila crece hacia abajo desde la esquina.
const newestFirst = computed(() => [...toasts].reverse());
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-2 top-[4.5rem] sm:inset-x-auto sm:left-6 sm:w-[24rem] sm:max-w-[calc(100vw-3rem)] lg:left-10"
      :style="{ zIndex: popoverZIndex + 1 }"
      data-testid="toast-host"
      data-toast-host
    >
      <!-- En bloque, no en flex: el que se va (absoluto) se queda donde estaba mientras se apaga. -->
      <TransitionGroup tag="ol" name="toast" class="relative" aria-label="Notificaciones">
        <ToastItem v-for="item in newestFirst" :key="item.id" :toast="item" class="pointer-events-auto mt-2 first:mt-0" @dismiss="dismissToast" />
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
