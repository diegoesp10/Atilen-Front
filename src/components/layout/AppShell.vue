<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AccountAvatar from '@/components/layout/account/AccountAvatar.vue';
import AccountMenu from '@/components/layout/account/AccountMenu.vue';
import { useAccountMenu } from '@/components/layout/account/useAccountMenu';
import BrandMark from '@/components/layout/BrandMark.vue';
import TabBar from '@/components/layout/nav/TabBar.vue';
import { useMainNav } from '@/components/layout/nav/useMainNav';
import LicenseBanner from '@/components/licensing/LicenseBanner.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import ToastHost from '@/components/ui/ToastHost.vue';
import LoadingBar from '@/components/layout/LoadingBar.vue';
import SeasonSwitcher from '@/components/layout/SeasonSwitcher.vue';
import ThemeToggle from '@/components/layout/ThemeToggle.vue';
import BackButton from '@/components/ui/BackButton.vue';
import Badge from '@/components/ui/Badge.vue';
import SearchTrigger from '@/components/search/SearchTrigger.vue';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { useSeasonStore } from '@/stores/season';
import AppFooter from '@/components/layout/AppFooter.vue';
import AlertBell from '@/components/alerts/AlertBell.vue';
import { useFit } from '@/composables/useFit';
import { useHandheld } from '@/composables/useHandheld';

// El buscador y el panel de la subida de vídeo solo existen con sesión: van en sus propios chunks, que se piden al pintar
// la cabecera con sesión y no entran en la carga inicial de quien solo visita. Flotan sobre la página, así que llegar un
// instante después no mueve nada.
const SearchPalette = defineAsyncComponent(() => import('@/components/search/SearchPalette.vue'));
const UploadDock = defineAsyncComponent(() => import('@/components/videos/UploadDock.vue'));

const auth = useAuthStore();
const season = useSeasonStore();
const route = useRoute();
const admin = useAdminSessionStore();
const { headerLinks, isActive } = useMainNav();
const { label: accountLabel, heading: accountHeading, detail: accountDetail, entries: accountEntries, adminEntries, profileActive, logout, logoutAdmin } =
  useAccountMenu();

// En el móvil y la tablet los apartados van siempre en la barra de abajo, como en las apps.
const handheld = useHandheld();

// Qué se ve en la cabecera: se mide lo que cabe de verdad (no por anchos fijos), así que vale con cualquier pantalla,
// zoom, cuenta o número de enlaces. De lo más completo a lo más recogido: buscador ancho, buscador estrecho y la lupa; si
// el menú aún no cabe entero, pasa a la barra de abajo (`tabbar`) y el buscador vuelve a probar sus tres anchos; después,
// la temporada y la cuenta también pasan a su «Más» (`tucked`), se va el nombre de la marca y, sin sesión, queda solo
// «Entrar» (`solo`: «Darme de alta» también va a «Más»). En el móvil y la tablet (`handheld`) el menú, la temporada y la
// cuenta ya están abajo, y se mide lo que queda. Nada encoge ni se corta con puntos suspensivos: todo lo de la fila es de
// ancho fijo y, si no cabe, se pasa al paso siguiente.
const HEADER_STEPS = [
  [],
  ['narrow'],
  ['compact'],
  ['tabbar'],
  ['tabbar', 'narrow'],
  ['tabbar', 'compact'],
  ['tabbar', 'compact', 'tucked'],
  ['tabbar', 'compact', 'tucked', 'nobrand'],
  ['tabbar', 'compact', 'tucked', 'nobrand', 'solo'],
];
const TAB_BAR_STEP = 3;
const TUCKED_STEP = 6;
const SOLO_STEP = 8;
const headerRow = ref<HTMLElement | null>(null);
const { step, fit } = useFit(headerRow, HEADER_STEPS);
const tabBar = computed(() => handheld.value || step.value >= TAB_BAR_STEP);
const tucked = computed(() => handheld.value || step.value >= TUCKED_STEP);
// Al pasar del escritorio a la tablet (o al revés) cambia lo que hay en la fila: se vuelve a medir.
watch(handheld, () => nextTick(fit));

// La sesión de administrador va aparte de la de las cuentas (nunca a la vez): se enseña como tal y se cierra en su menú.
// Con ella se navega por toda la web en solo lectura, buscador incluido (encuentra también las plantillas internas).
const canSearch = computed(() => auth.isAuthenticated || admin.isActive);
</script>

<template>
  <!-- Al menos tan alta como lo que se ve ahora (dvh, que sigue a las barras del navegador del móvil; 100vh es la pantalla
       con las barras escondidas): con poco contenido el pie queda abajo del todo, ni tapado por la barra ni con césped
       debajo, y la página no se desplaza para nada. -->
  <div class="flex min-h-dvh flex-col">
    <!-- z-45: la cabecera y sus desplegables (avisos, temporada, cuenta) quedan por encima de todo lo de la página y del aviso de
         cookies (z-40); solo los modales (z-50) la tapan. -->
    <header class="sticky top-0 z-45 border-b border-line bg-surface/95 pt-(--safe-top)">
      <!-- La fila se mide (useFit) y sus marcas data-* dicen qué se ve; nada de ella encoge (todo shrink-0). Ocupa todo el
           ancho, sin el marco de la página (max-w-page): en una pantalla ancha la marca queda a la izquierda del todo, la
           cuenta a la derecha del todo, y el sitio que sobra es para el menú, el nombre de la marca y el
           buscador, que así no se pliegan. Es una rejilla de tres columnas (1fr / auto / 1fr) para que el menú quede
           centrado en la pantalla y no en el hueco entre los lados, que no miden lo mismo. Si el lado más ancho no cabe en
           su mitad, el menú se aparta del centro lo justo; si ni así cabe, useFit pasa al paso siguiente. Los lados nunca
           miden menos que lo que llevan (minmax(max-content, 1fr)): con 1fr a secas, el min-w-tap de la marca haría su
           columna de 44 px, la fila «cabría» y el buscador taparía el nombre. Cada pieza tiene su columna fija. Con la barra de abajo (data-tabbar) el menú va en ella; con data-tucked también la
           temporada y la cuenta, en su «Más», y arriba quedan la marca, el buscador y los avisos. En el móvil y la tablet
           (data-handheld) es siempre así. -->
      <div
        ref="headerRow"
        class="group/hdr grid h-16 w-full grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-x-6 px-4 data-[handheld]:gap-x-3 data-[tabbar]:gap-x-3 sm:px-6 lg:px-10"
        :data-handheld="handheld ? '' : undefined"
      >
        <RouterLink to="/" class="col-start-1 flex shrink-0 items-center gap-2 justify-self-start pointer-coarse:min-h-tap pointer-coarse:min-w-tap sm:gap-3" aria-label="Atilen: inicio">
          <BrandMark :size="34" />
          <span class="whitespace-nowrap font-display text-xl font-bold uppercase tracking-wide text-slate-900 group-data-[nobrand]/hdr:hidden sm:text-2xl">Atilen</span>
        </RouterLink>

        <nav class="col-start-2 flex shrink-0 items-center gap-1 justify-self-center group-data-[handheld]/hdr:hidden group-data-[tabbar]/hdr:hidden" aria-label="Principal">
          <RouterLink
            v-for="link in headerLinks"
            :key="link.to"
            :to="link.to"
            class="shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-semibold transition 2xl:px-3"
            :class="isActive(link) ? 'bg-action text-white' : 'text-slate-600 hover:bg-surface-2 hover:text-slate-900'"
            :aria-current="isActive(link) ? 'page' : undefined"
          >
            {{ link.label }}
          </RouterLink>
        </nav>

        <div class="col-start-3 flex shrink-0 items-center gap-2 justify-self-end">
          <div v-if="canSearch" class="w-60 shrink-0 group-data-[narrow]/hdr:w-44 group-data-[compact]/hdr:hidden">
            <SearchTrigger />
          </div>
          <div v-if="canSearch" class="hidden shrink-0 group-data-[compact]/hdr:block">
            <SearchTrigger compact />
          </div>
          <!-- Recogidas (tucked), la temporada y la cuenta van en «Más» de la barra de abajo: arriba quedan la lupa y los
               avisos. Con cuenta, el tema se elige en «Apariencia» de su menú (o en su configuración); sin sesión, con el sol
               o la luna que va delante de «Entrar» (o en «Más»). -->
          <div class="shrink-0 group-data-[handheld]/hdr:hidden group-data-[tucked]/hdr:hidden">
            <SeasonSwitcher />
          </div>
          <AlertBell v-if="auth.isAuthenticated && !admin.isActive" class="shrink-0" data-fit-ignore />

          <div class="flex shrink-0 items-center gap-2">
            <!-- El administrador: «Administrador» despliega su menú (Actualizar, Configuración, Apariencia, Idioma y Cerrar
                 sesión), sin su nombre. -->
            <AccountMenu
              v-if="admin.isActive"
              class="group-data-[handheld]/hdr:hidden group-data-[tucked]/hdr:hidden"
              label="Administrador"
              heading="Administrador"
              :entries="adminEntries"
              trigger-class="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-2 py-1 text-sm text-slate-700 transition hover:bg-surface-2"
              @logout="logoutAdmin"
            >
              <template #default="{ open }">
                <Icon icon="lock" class="h-3.5 w-3.5 shrink-0 text-accent-400" />
                <Badge tone="red" class="shrink-0">Administrador</Badge>
                <Icon icon="chevron-down" class="h-3 w-3 shrink-0 text-slate-500 transition-transform" :class="open ? 'rotate-180' : ''" />
              </template>
            </AccountMenu>
            <!-- La cuenta: su cara (escudo, foto o icono), que nunca se encoge, despliega su menú con el email, Mi perfil,
                 Configuración, Apariencia, Idioma y Cerrar sesión. Quién eres y tu equipo van en el título. -->
            <AccountMenu
              v-else-if="auth.isAuthenticated && auth.account"
              class="group-data-[handheld]/hdr:hidden group-data-[tucked]/hdr:hidden"
              :label="accountLabel"
              :heading="accountHeading"
              :detail="accountDetail"
              :entries="accountEntries"
              :trigger-class="profileActive ? 'btn-ghost shrink-0 px-2 text-brand-500' : 'btn-ghost shrink-0 px-2'"
              @logout="logout"
            >
              <AccountAvatar :active="profileActive" />
            </AccountMenu>
            <!-- Sin sesión, «Entrar» siempre a la vista; si no cabe, «Darme de alta» pasa a «Más» (paso `solo`). -->
            <template v-else>
              <ThemeToggle class="group-data-[handheld]/hdr:hidden group-data-[tucked]/hdr:hidden" />
              <RouterLink to="/login" class="btn-ghost shrink-0 whitespace-nowrap">Entrar</RouterLink>
              <RouterLink to="/registro" class="btn-primary shrink-0 whitespace-nowrap group-data-[solo]/hdr:hidden">Darme de alta</RouterLink>
            </template>
          </div>
        </div>
      </div>
    </header>

    <LoadingBar />
    <div v-if="admin.isActive" class="border-b border-danger-line bg-danger-soft px-4 py-2 text-center text-sm text-slate-700">
      <Icon icon="eye" class="mr-1.5 h-3.5 w-3.5 text-danger" />
      <strong class="text-slate-900">Modo administrador:</strong> ves lo de todos los clubes, técnicos y jugadores solo para consultar; cada cuenta edita lo suyo.
      <RouterLink to="/jobs" class="ml-1 font-semibold text-accent-400 hover:underline">Ir a la administración</RouterLink>
    </div>
    <div v-if="!season.isCurrent && season.selected" class="border-b border-warning-line bg-warning-soft px-4 py-2 text-center text-sm text-warning">
      Estás viendo la temporada <strong class="tabular-nums">{{ season.selected.label }}</strong>: solo consulta.
      <button type="button" class="ml-1 font-semibold underline hover:no-underline" @click="season.select(null)">
        Volver a la actual{{ season.current ? ` (${season.current.label})` : '' }}
      </button>
    </div>
    <LicenseBanner />
    <SearchPalette v-if="canSearch" />
    <ConfirmDialog />
    <ToastHost />
    <UploadDock v-if="auth.isAuthenticated" />

    <main class="mx-auto w-full max-w-page flex-1 px-4 py-6 max-[360px]:px-2 sm:px-6 sm:py-8 lg:px-10">
      <div v-if="!route.meta.root && !route.meta.error" class="mb-4">
        <BackButton />
      </div>
      <slot />
    </main>

    <AppFooter />
    <TabBar v-if="tabBar" :tucked="tucked" :signup-in-more="step >= SOLO_STEP" />
  </div>
</template>
