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

// Enlaces y «Preferencias de cookies» con el mismo aspecto; con el dedo, cada uno con su zona táctil entera.
const linkClass =
  'inline-flex items-center gap-2 rounded-sm py-1 pointer-coarse:min-h-tap text-slate-600 underline-offset-4 transition-colors hover:text-slate-900 hover:underline ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400';
</script>

<template>
  <!-- Pie bajo y alineado. Con sitio (68rem del ancho del pie, por @container), una sola fila: los enlaces centrados y el
       «©» a la derecha, a su misma altura (rejilla 1fr/auto/1fr, como la cabecera). Más estrecho, los enlaces bajan de
       línea centrados y el «©» va debajo, a la derecha. El aviso de cookies flota encima y no le pide sitio. -->
  <footer class="border-t border-line bg-surface px-4 pt-2 pb-[calc(0.5rem+var(--bottom-inset))] text-sm sm:px-6 lg:px-10">
    <div class="@container mx-auto w-full max-w-page">
      <div
        class="flex flex-col gap-1 @[68rem]:grid @[68rem]:grid-cols-[1fr_auto_1fr] @[68rem]:items-center @[68rem]:gap-x-5"
        data-testid="footer-row"
      >
        <nav aria-label="Pie de página" class="@[68rem]:col-start-2">
          <ul class="flex flex-wrap items-center justify-center gap-x-5 leading-5">
            <li v-for="link in links" :key="link.label">
              <RouterLink v-if="'to' in link" :to="link.to" :class="linkClass">{{ link.label }}</RouterLink>
              <a v-else :href="link.href" :class="linkClass">{{ link.label }}</a>
            </li>
            <li>
              <button type="button" :class="linkClass" @click="consent.openPreferences()"><PrivacyChoicesIcon />Preferencias de cookies</button>
            </li>
          </ul>
        </nav>
        <p class="self-end whitespace-nowrap text-xs text-slate-500 sm:text-sm @[68rem]:col-start-3 @[68rem]:self-auto @[68rem]:justify-self-end">© {{ year }} {{ copyrightHolder }}</p>
      </div>
    </div>
  </footer>
</template>
