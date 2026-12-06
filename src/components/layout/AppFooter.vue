<script setup lang="ts">
import PrivacyChoicesIcon from '@/components/privacy/PrivacyChoicesIcon.vue';
import { copyrightHolder, legalEntity } from '@/legal/entity';
import { useConsentStore } from '@/stores/consent';

type FooterLink = { label: string; to: string } | { label: string; href: string };

const consent = useConsentStore();

// El año del «©» es el de hoy, nunca uno escrito a mano.
const year = new Date().getFullYear();

const links: readonly FooterLink[] = [
  { label: 'Asistencia', href: `mailto:${legalEntity.supportEmail}` },
  { label: 'Fuentes de datos', to: '/fuentes-de-datos' },
  { label: 'Condiciones de uso', to: '/condiciones' },
  { label: 'Política de privacidad', to: '/privacidad' },
  { label: 'Política de cookies', to: '/cookies' },
];

const linkClass = 'rounded-sm text-slate-600 underline-offset-4 transition-colors hover:text-slate-900 hover:underline';
</script>

<template>
  <!-- Con el aviso de cookies a la vista, el pie deja debajo su alto para que no tape el final de la página (las
       preferencias son una ventana con velo y no piden sitio). A todo el ancho, como la cabecera: los enlaces empiezan
       bajo la marca y el «©» acaba bajo la cuenta. -->
  <footer
    class="border-t border-line bg-surface px-4 py-5 text-sm sm:px-6 lg:px-10"
    :class="consent.bannerVisible ? 'pb-[calc(var(--cookie-panel-h,0px)+1.5rem)]' : ''"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
      <!-- Una fila de enlaces separados por una raya fina (el borde izquierdo de cada uno). Cuando no caben, bajan de
           línea: la lista se corre a la izquierda lo que mide una raya con su hueco y la caja recorta solo en horizontal
           (overflow-x: clip deja ver el foco por arriba y por abajo), así que la raya del primero de cada línea queda
           fuera y ninguna línea empieza con ella. El relleno de la caja, devuelto con margen negativo, deja ver el foco
           del primero. -->
      <nav aria-label="Pie de página" class="-mx-2 min-w-0 overflow-x-clip px-2">
        <ul class="-ml-[calc(1rem+1px)] flex flex-wrap items-center gap-y-2 leading-5">
          <li v-for="link in links" :key="link.label" class="border-l border-line px-4">
            <RouterLink v-if="'to' in link" :to="link.to" :class="linkClass">{{ link.label }}</RouterLink>
            <a v-else :href="link.href" :class="linkClass">{{ link.label }}</a>
          </li>
          <li class="border-l border-line px-4">
            <button
              type="button"
              class="inline-flex items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
              :class="linkClass"
              @click="consent.openPreferences()"
            >
              <PrivacyChoicesIcon />Preferencias de cookies
            </button>
          </li>
        </ul>
      </nav>
      <p class="shrink-0 whitespace-nowrap text-slate-500">© {{ year }} {{ copyrightHolder }}</p>
    </div>
  </footer>
</template>
