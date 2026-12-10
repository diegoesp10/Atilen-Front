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

// Con un número impar de enlaces, el último ocupa las dos columnas del móvil y queda centrado bajo los demás.
const spansBoth = (index: number) => links.length % 2 === 1 && index === links.length - 1;

const linkClass =
  'inline-block rounded-sm py-1 pointer-coarse:py-3 text-slate-600 underline-offset-4 transition-colors hover:text-slate-900 hover:underline ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400';
</script>

<template>
  <!-- Con el aviso de cookies a la vista, el pie deja debajo su alto para que no tape el final de la página (las
       preferencias son una ventana con velo y no piden sitio). Los enlaces, centrados: en el móvil, los enlaces en dos columnas
       (una sola por debajo de 20rem) y las preferencias de cookies como una píldora debajo; desde sm, una fila que, si
       no cabe, baja de línea también centrada (sin rayas entre enlaces, que en una línea centrada quedarían al principio
       de alguna). El «©» va siempre debajo, a la derecha. -->
  <footer
    class="border-t border-line bg-surface px-4 py-6 text-sm sm:px-6 lg:px-10"
    :class="consent.bannerVisible ? 'pb-[calc(var(--cookie-panel-h,0px)+1.5rem+var(--safe-bottom))]' : 'pb-[calc(1.5rem+var(--safe-bottom))]'"
  >
    <div class="mx-auto flex w-full max-w-page flex-col items-center gap-4 text-center">
      <nav aria-label="Pie de página" class="@container w-full">
        <ul
          class="mx-auto grid max-w-sm grid-cols-1 justify-items-center gap-x-6 gap-y-1 leading-5 @[20rem]:grid-cols-2
            sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-8 sm:gap-y-2"
        >
          <li v-for="(link, index) in links" :key="link.label" :class="spansBoth(index) ? '@[20rem]:col-span-2' : ''">
            <RouterLink v-if="'to' in link" :to="link.to" :class="linkClass">{{ link.label }}</RouterLink>
            <a v-else :href="link.href" :class="linkClass">{{ link.label }}</a>
          </li>
          <li class="col-span-full mt-3 sm:mt-0">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-slate-600 transition-colors pointer-coarse:min-h-tap
                hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400
                sm:rounded-sm sm:border-0 sm:px-0 sm:py-1 sm:underline-offset-4 sm:hover:underline"
              @click="consent.openPreferences()"
            >
              <PrivacyChoicesIcon />Preferencias de cookies
            </button>
          </li>
        </ul>
      </nav>
      <p class="self-end whitespace-nowrap text-right text-xs text-slate-500 sm:text-sm">© {{ year }} {{ copyrightHolder }}</p>
    </div>
  </footer>
</template>
