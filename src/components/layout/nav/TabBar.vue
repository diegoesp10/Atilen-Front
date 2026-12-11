<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useEventListener, useResizeObserver } from '@vueuse/core';
import { useRoute } from 'vue-router';
import { useAccountMenu } from '@/components/layout/account/useAccountMenu';
import { tabBarAriaLabel } from '@/components/layout/nav/mainNav';
import TabBarMore from '@/components/layout/nav/TabBarMore.vue';
import { useMainNav } from '@/components/layout/nav/useMainNav';
import { useOnScreenKeyboard } from '@/composables/useOnScreenKeyboard';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';

// La barra de abajo del móvil y la tablet (o de una ventana donde el menú de la cabecera no cabe): los cuatro apartados
// principales de la cuenta, con su icono, y «Más», que sube una hoja con el resto, la temporada y la cuenta. Va fija
// abajo, por encima de la página y debajo de las ventanas. Lo que mide (con la zona segura de abajo) queda en
// --tab-bar-h, y lo que también flota abajo (el aviso de cookies, los avisos, la subida de vídeo) se pone encima con
// --bottom-inset (style.css). Mientras se escribe con el dedo baja y se esconde para dejar sitio al teclado, pero sin
// soltar su hueco: si la página se moviera al volver (al tocar «Entrar» con el teclado abierto, por ejemplo), el toque
// caería en otro sitio.
const props = defineProps<{
  /** La temporada y la cuenta no están en la cabecera y van en «Más». */
  tucked: boolean;
  /** «Darme de alta» no cabe en la cabecera y va en «Más». */
  signupInMore: boolean;
}>();

const route = useRoute();
const auth = useAuthStore();
const admin = useAdminSessionStore();
const { tabBar, isActive } = useMainNav();
const { profileActive } = useAccountMenu();
const typing = useOnScreenKeyboard();

const open = ref(false);
const bar = ref<HTMLElement | null>(null);
const moreButton = ref<HTMLButtonElement | null>(null);

// «Más» sale si tiene algo dentro: apartados que no caben, la temporada y la cuenta recogidas o, sin sesión, la
// configuración. Se marca si la página abierta es de las suyas: un apartado de dentro o, recogida, la cuenta (perfil,
// suscripción, configuración).
const guest = computed(() => !auth.isAuthenticated && !admin.isActive);
const hasMore = computed(() => tabBar.value.more.length > 0 || props.tucked || guest.value);
const moreActive = computed(() => tabBar.value.more.some(isActive) || ((props.tucked || guest.value) && profileActive.value));

// Un clic de teclado llega con detail 0: entonces el foco pasa a lo primero de la hoja.
async function toggle(event: MouseEvent) {
  open.value = !open.value;
  if (!open.value || event.detail !== 0) return;
  await nextTick();
  document.querySelector<HTMLElement>('#tab-bar-more :is(a, button)')?.focus();
}

function close(focusButton = false) {
  open.value = false;
  if (focusButton) moreButton.value?.focus();
}

// Se cierra al navegar, al pulsar fuera, con Escape (el foco vuelve a «Más») y si la barra se aparta para el teclado.
watch(() => route.fullPath, () => close());
watch(typing, (value) => {
  if (value) close();
});
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return;
  close(true);
});

const root = document.documentElement;
useResizeObserver(bar, (entries) => {
  const height = entries[0]?.borderBoxSize?.[0]?.blockSize ?? entries[0]?.contentRect.height ?? 0;
  root.style.setProperty('--tab-bar-h', `${Math.ceil(height)}px`);
});
onBeforeUnmount(() => root.style.removeProperty('--tab-bar-h'));

const tabClass =
  'relative flex h-14 w-full flex-col items-center justify-center gap-1 px-0.5 transition-colors ' +
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400';
const tone = (active: boolean) => (active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900');
</script>

<template>
  <!-- z-46: por encima de la hoja de «Más» y su velo (z-45), que sale de detrás de ella; los modales (z-50) la tapan. -->
  <nav
    ref="bar"
    aria-label="Principal"
    class="@container fixed inset-x-0 bottom-0 z-46 border-t border-line bg-surface pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left) transition-[translate,visibility] duration-200 motion-reduce:transition-none"
    :class="typing ? 'invisible translate-y-full' : ''"
    data-testid="tab-bar"
  >
    <ul class="mx-auto grid max-w-xl" :class="hasMore ? 'grid-cols-5' : 'grid-cols-4'">
      <li v-for="link in tabBar.tabs" :key="link.to">
        <RouterLink
          :to="link.to"
          :class="[tabClass, tone(isActive(link))]"
          :aria-label="tabBarAriaLabel(link)"
          :aria-current="isActive(link) ? 'page' : undefined"
        >
          <span v-if="isActive(link)" class="absolute inset-x-2 top-0 h-0.5 rounded-b-full bg-brand-500" aria-hidden="true" />
          <Icon :icon="link.icon" class="h-5 w-5" />
          <span class="tab-label">{{ link.short ?? link.label }}</span>
        </RouterLink>
      </li>
      <li v-if="hasMore">
        <button
          ref="moreButton"
          type="button"
          :class="[tabClass, tone(open || moreActive)]"
          :aria-expanded="open"
          aria-controls="tab-bar-more"
          @click="toggle"
        >
          <span v-if="moreActive && !open" class="absolute inset-x-2 top-0 h-0.5 rounded-b-full bg-brand-500" aria-hidden="true" />
          <Icon :icon="open ? 'xmark' : 'bars'" class="h-5 w-5" />
          <span class="tab-label">Más</span>
        </button>
      </li>
    </ul>
  </nav>

  <Transition name="tab-bar-fade">
    <div v-if="open" class="fixed inset-0 z-45 touch-none bg-scrim/40" aria-hidden="true" @click="close()" />
  </Transition>
  <Transition name="tab-bar-sheet">
    <TabBarMore v-if="open" :links="tabBar.more" :is-active="isActive" :tucked="tucked" :signup="signupInMore" @close="close()" />
  </Transition>
</template>

<style scoped>
/* Una línea, sin cortar: en el móvil más estrecho, donde un rótulo largo no cabría en su quinto de la barra, la letra se
   estrecha (Archivo es variable también a lo ancho) antes que partirlo o ponerle «…». La barra es el contenedor. */
.tab-label {
  max-width: 100%;
  white-space: nowrap;
  font-size: var(--text-2xs);
  font-weight: 600;
  line-height: 1;
}
@container (max-width: 22rem) {
  .tab-label {
    font-variation-settings: "wdth" 80;
  }
}

.tab-bar-fade-enter-active,
.tab-bar-fade-leave-active {
  transition: opacity 0.2s ease;
}
.tab-bar-fade-enter-from,
.tab-bar-fade-leave-to {
  opacity: 0;
}
.tab-bar-sheet-enter-active,
.tab-bar-sheet-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.tab-bar-sheet-enter-from,
.tab-bar-sheet-leave-to {
  opacity: 0;
  transform: translateY(1rem);
}
@media (prefers-reduced-motion: reduce) {
  .tab-bar-fade-enter-active,
  .tab-bar-fade-leave-active,
  .tab-bar-sheet-enter-active,
  .tab-bar-sheet-leave-active {
    transition: none;
  }
}
</style>
