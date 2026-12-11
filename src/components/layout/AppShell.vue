<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import AccountAvatar from '@/components/layout/account/AccountAvatar.vue';
import AccountMenu from '@/components/layout/account/AccountMenu.vue';
import AccountMenuPanel from '@/components/layout/account/AccountMenuPanel.vue';
import type { AccountMenuEntry } from '@/components/layout/account/types';
import BrandMark from '@/components/layout/BrandMark.vue';
import LicenseBanner from '@/components/licensing/LicenseBanner.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import ToastHost from '@/components/ui/ToastHost.vue';
import LoadingBar from '@/components/layout/LoadingBar.vue';
import SeasonSwitcher from '@/components/layout/SeasonSwitcher.vue';
import ThemeToggle from '@/components/layout/ThemeToggle.vue';
import BackButton from '@/components/ui/BackButton.vue';
import Badge from '@/components/ui/Badge.vue';
import SearchTrigger from '@/components/search/SearchTrigger.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { useSeasonStore } from '@/stores/season';
import { accountTypeLabels } from '@/utils/format';
import AppFooter from '@/components/layout/AppFooter.vue';
import { useVideoUploadStore } from '@/stores/videoUpload';
import AlertBell from '@/components/alerts/AlertBell.vue';
import { useFit } from '@/composables/useFit';

// El buscador y el panel de la subida de vídeo solo existen con sesión: van en sus propios chunks, que se piden al pintar
// la cabecera con sesión y no entran en la carga inicial de quien solo visita. Flotan sobre la página, así que llegar un
// instante después no mueve nada.
const SearchPalette = defineAsyncComponent(() => import('@/components/search/SearchPalette.vue'));
const UploadDock = defineAsyncComponent(() => import('@/components/videos/UploadDock.vue'));

const auth = useAuthStore();
const season = useSeasonStore();
const router = useRouter();
const route = useRoute();
const admin = useAdminSessionStore();
const menuOpen = ref(false);

interface NavLink {
  to: string;
  label: string;
  /** Solo se marca activo con la ruta exacta (para rutas que son prefijo de otras). */
  exact?: boolean;
}

const links = computed<NavLink[]>(() => {
  const items: NavLink[] = [];

  if (admin.isActive && !auth.isAuthenticated) items.push({ to: '/jobs', label: 'Administración' });
  // El técnico sin club no tiene plantillas: su página principal es su panel.
  if (auth.isCoach) items.push({ to: '/', label: auth.isIndependent ? 'Mi panel' : 'Mis plantillas', exact: true });
  if (auth.isClub) items.push({ to: '/', label: 'Mi club', exact: true });

  if (auth.isPlayer) {
    items.push({ to: '/', label: 'Mi panel', exact: true });
    const squad = auth.playerSquad;
    if (squad) {
      items.push({ to: `/plantillas/${squad.squadId}`, label: 'Mi plantilla', exact: true });
      items.push({ to: `/plantillas/${squad.squadId}/partidos`, label: 'Partidos' });
      // La agenda de su plantilla (el calendario, con «Lo próximo», y sus convocatorias de partido, en pestañas): la
      // plantilla ya no tiene pestaña «Agenda» y «Mis convocatorias» ya no va suelta en la cabecera.
      items.push({ to: '/mi-agenda', label: 'Agenda' });
    }
  }

  // Herramientas propias, con club o sin él: el técnico, su Agenda (calendario, biblioteca, jugadas y seguimiento, en
  // pestañas); el jugador, sus jugadas y su seguimiento.
  if (auth.isCoach) items.push({ to: '/agenda', label: 'Agenda' });
  if (auth.isPlayer) items.push({ to: '/mis-jugadas', label: 'Mis jugadas' }, { to: '/seguimiento', label: 'Seguimiento' });

  // Pases por partido: el club gestiona solicitudes, precios y ventas; el resto de cuentas, los que ha canjeado. La
  // taquilla (asistentes y entradas de sus partidos) y la agenda de todos sus equipos son solo del club.
  if (auth.isClub) items.push({ to: '/club/agenda', label: 'Agenda' }, { to: '/club/pases', label: 'Pases' }, { to: '/club/taquilla', label: 'Taquilla' });
  else if (auth.isAuthenticated) items.push({ to: '/mis-pases', label: 'Mis pases' });

  items.push({ to: '/equipos', label: 'Equipos' }, { to: '/liga', label: 'Liga' }, { to: '/arbitros', label: 'Árbitros' });
  return items;
});

// Qué se ve en la cabecera: se mide lo que cabe de verdad (no por anchos fijos), así que vale con cualquier pantalla,
// zoom, cuenta o número de enlaces. De lo más completo a lo más recogido: buscador ancho, buscador estrecho, la lupa,
// sin el nombre de la marca y, si el menú aún no cabe entero, la hamburguesa (con la marca si hay sitio). Nada encoge
// ni se corta con puntos suspensivos: todo lo de la fila es de ancho fijo y, si no cabe, se pasa al paso siguiente.
const headerRow = ref<HTMLElement | null>(null);
const header = ref<HTMLElement | null>(null);
const burgerButton = ref<HTMLButtonElement | null>(null);
const { step } = useFit(headerRow, [[], ['narrow'], ['compact'], ['compact', 'nobrand'], ['compact', 'burger'], ['compact', 'burger', 'nobrand']]);
const burger = computed(() => step.value >= 4);

// El menú de hamburguesa se cierra al navegar, al volver a caber todo, al pulsar fuera de la cabecera o con Escape.
watch(() => route.fullPath, () => {
  menuOpen.value = false;
});
watch(burger, (value) => {
  if (!value) menuOpen.value = false;
});
onClickOutside(header, () => {
  menuOpen.value = false;
});
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !menuOpen.value) return;
  menuOpen.value = false;
  burgerButton.value?.focus();
});

const isActive = (link: NavLink) =>
  link.exact ? route.path === link.to : route.path === link.to || route.path.startsWith(`${link.to}/`);

const teamLabel = computed(() => {
  if (auth.playerSquad) return auth.playerSquad.teamShortName;
  if (auth.isClub) return auth.club ? (auth.club.teams.length === 1 ? '1 equipo' : `${auth.club.teams.length} equipos`) : null;
  const squads = auth.coachSquads;
  if (squads.length === 1) return squads[0]?.teamShortName ?? null;
  return squads.length > 1 ? `${squads.length} plantillas` : null;
});

// El menú de la cuenta (AccountMenu en la cabecera, AccountMenuPanel en el menú ☰): arriba el email con el que entra y,
// debajo, quién es (nombre, tipo de cuenta y su equipo), que es también el título de su botón. Sin email en la sesión,
// quién es va arriba.
const accountSummary = computed(() =>
  auth.account ? [auth.displayName, accountTypeLabels[auth.account.type], teamLabel.value].filter(Boolean).join(' · ') : '',
);
const accountLabel = computed(() => `Tu cuenta · ${accountSummary.value}`);
const accountHeading = computed(() => auth.email ?? accountSummary.value);
const accountDetail = computed(() => (auth.email ? accountSummary.value : undefined));
// Sus opciones: «Mi perfil» (técnico y jugador), «Mi suscripción» (club y técnico: todo lo que conlleva su licencia, siempre
// a mano) y «Configuración» (la del jugador está dentro de «Mi perfil»).
const accountEntries = computed<AccountMenuEntry[]>(() => [
  ...(auth.profileRoute ? [{ label: 'Mi perfil', to: auth.profileRoute }] : []),
  ...(auth.isClub || auth.isCoach ? [{ label: 'Mi suscripción', to: { name: 'my-subscription' } }] : []),
  { label: 'Configuración', to: { name: 'settings' } },
]);
// Con su perfil o su configuración abiertos, la cara del botón lleva el color de la marca.
const profileActive = computed(() => {
  if (route.name === 'settings' || route.name === 'my-subscription') return true;
  if (auth.isPlayer) return route.name === 'my-profile';
  return auth.isCoach && route.name === 'coach' && route.params.coachId === auth.coach?.id;
});

// «Cerrar sesión» avisa antes de cerrar la sesión: un clic sin querer no echa a nadie. Con un vídeo subiéndose, avisa de que se
// para (lo recibido se guarda y se continúa eligiendo el mismo archivo).
const videoUpload = useVideoUploadStore();
async function logout() {
  menuOpen.value = false;
  const uploading = videoUpload.active && videoUpload.job
    ? ` Se está subiendo el vídeo de ${videoUpload.job.matchTitle} (${videoUpload.percent} %): se para, y lo que ya ha llegado se guarda 24 horas para seguir eligiendo el mismo archivo.`
    : '';
  const ok = await confirmDialog({
    title: 'Cerrar sesión',
    message: `Estás cerrando la sesión en este dispositivo. Para volver a entrar necesitarás tu email y tu contraseña.${uploading}`,
    confirmLabel: 'Cerrar sesión',
  });
  if (!ok) return;
  auth.logout();
  void router.push({ name: 'login' });
}

// La sesión de administrador va aparte de la de las cuentas (nunca a la vez): se enseña como tal y se cierra aquí.
// Con ella se navega por toda la web en solo lectura, buscador incluido (encuentra también las plantillas internas).
const canSearch = computed(() => auth.isAuthenticated || admin.isActive);
async function logoutAdmin() {
  menuOpen.value = false;
  const ok = await confirmDialog({
    title: 'Cerrar la sesión de administrador',
    message: 'Estás cerrando la sesión de administrador. Para volver a entrar tendrás que identificarte de nuevo.',
    confirmLabel: 'Cerrar sesión',
  });
  if (!ok) return;
  admin.end();
  void router.push({ name: 'jobs' });
}
// El menú del administrador: «Actualizar» (solo en la administración: vuelve a cargar sus datos) y «Configuración» (no tiene
// perfil). Sin su nombre de usuario.
const adminEntries = computed<AccountMenuEntry[]>(() => [
  ...(route.name === 'jobs' ? [{ label: 'Actualizar', action: () => admin.requestRefresh() }] : []),
  { label: 'Configuración', to: { name: 'settings' } },
]);
</script>

<template>
  <!-- Al menos tan alta como lo que se ve ahora (dvh, que sigue a las barras del navegador del móvil; 100vh es la pantalla
       con las barras escondidas): con poco contenido el pie queda abajo del todo, ni tapado por la barra ni con césped
       debajo, y la página no se desplaza para nada. -->
  <div class="flex min-h-dvh flex-col">
    <!-- z-45: la cabecera y sus desplegables (avisos, temporada, cuenta) quedan por encima de todo lo de la página y del aviso de
         cookies (z-40); solo los modales (z-50) la tapan. -->
    <header ref="header" class="sticky top-0 z-45 border-b border-line bg-surface/95 pt-(--safe-top)">
      <!-- La fila se mide (useFit) y sus marcas data-* dicen qué se ve; nada de ella encoge (todo shrink-0). Ocupa todo el
           ancho, sin el marco de la página (max-w-page): en una pantalla ancha la marca queda a la izquierda del todo, la
           cuenta a la derecha del todo, y el sitio que sobra es para el menú, el nombre de la marca y el
           buscador, que así no se pliegan. Es una rejilla de tres columnas (1fr / auto / 1fr) para que el menú quede
           centrado en la pantalla y no en el hueco entre los lados, que no miden lo mismo. Si el lado más ancho no cabe en
           su mitad, el menú se aparta del centro lo justo; si ni así cabe, useFit pasa al paso siguiente. Cada pieza
           tiene su columna fija: con la hamburguesa, el menú no está y la cuenta sigue a la derecha. -->
      <div ref="headerRow" class="group/hdr grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center gap-x-6 px-4 data-[burger]:gap-x-3 sm:px-6 lg:px-10">
        <RouterLink to="/" class="col-start-1 flex shrink-0 items-center gap-2 justify-self-start pointer-coarse:min-h-tap sm:gap-3" aria-label="Atilen: inicio">
          <BrandMark :size="34" />
          <span class="whitespace-nowrap font-display text-xl font-bold uppercase tracking-wide text-slate-900 group-data-[nobrand]/hdr:hidden sm:text-2xl">Atilen</span>
        </RouterLink>

        <nav class="col-start-2 flex shrink-0 items-center gap-1 justify-self-center group-data-[burger]/hdr:hidden" aria-label="Principal">
          <RouterLink
            v-for="link in links"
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
          <!-- Con la hamburguesa, la temporada y la cuenta van dentro del menú: fuera quedan la lupa y los avisos. Con cuenta,
               el tema se elige en «Apariencia» de su menú (o en su configuración); sin sesión, con el sol o la luna que va
               delante de «Entrar» (o en el menú, con la hamburguesa). -->
          <div class="shrink-0 group-data-[burger]/hdr:hidden">
            <SeasonSwitcher />
          </div>
          <AlertBell v-if="auth.isAuthenticated && !admin.isActive" class="shrink-0" data-fit-ignore />

          <div class="flex shrink-0 items-center gap-2 group-data-[burger]/hdr:hidden">
            <!-- El administrador: «Administrador» despliega su menú (Actualizar, Configuración, Apariencia, Idioma y Cerrar
                 sesión), sin su nombre. -->
            <AccountMenu
              v-if="admin.isActive"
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
              :label="accountLabel"
              :heading="accountHeading"
              :detail="accountDetail"
              :entries="accountEntries"
              :trigger-class="profileActive ? 'btn-ghost shrink-0 px-2 text-brand-500' : 'btn-ghost shrink-0 px-2'"
              @logout="logout"
            >
              <AccountAvatar :active="profileActive" />
            </AccountMenu>
            <template v-else>
              <ThemeToggle />
              <RouterLink to="/login" class="btn-ghost shrink-0 whitespace-nowrap">Entrar</RouterLink>
              <RouterLink to="/registro" class="btn-primary shrink-0 whitespace-nowrap">Darme de alta</RouterLink>
            </template>
          </div>

          <button
            ref="burgerButton"
            type="button"
            class="btn-ghost hidden shrink-0 px-2 group-data-[burger]/hdr:inline-flex"
            :aria-label="menuOpen ? 'Cerrar el menú' : 'Abrir el menú'"
            :aria-expanded="menuOpen"
            aria-controls="app-menu"
            @click="menuOpen = !menuOpen"
          >
            <Icon :icon="menuOpen ? 'xmark' : 'bars'" class="h-5 w-5" />
          </button>
        </div>
      </div>

      <!-- Con poca altura (un móvil en horizontal) el menú se desplaza por dentro en lugar de salirse de la pantalla. -->
      <div v-if="menuOpen && burger" id="app-menu" class="max-h-[calc(100dvh-4rem-var(--safe-top))] overflow-y-auto border-t border-line bg-surface px-4 py-2">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="block rounded-md px-3 py-2 text-sm font-semibold"
          :class="isActive(link) ? 'bg-brand-500/15 text-brand-500' : 'text-slate-700 hover:bg-surface-2'"
          @click="menuOpen = false"
        >
          {{ link.label }}
        </RouterLink>
        <!-- Sin sesión, la configuración (el tema, también «Como el sistema»); con ella, van en el menú de la cuenta, abajo. -->
        <RouterLink v-if="!auth.isAuthenticated && !admin.isActive" :to="{ name: 'settings' }" class="block rounded-md px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-surface-2" @click="menuOpen = false">Configuración</RouterLink>
        <div v-if="season.seasons.length" class="mt-2 border-t border-line px-3 pt-2">
          <p class="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Icon icon="calendar-check" class="h-3 w-3" /> Temporada
          </p>
          <div class="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Temporada">
            <button
              v-for="item in season.seasons"
              :key="item.id"
              type="button"
              role="radio"
              :aria-checked="item.id === season.selected?.id"
              class="rounded-full border px-3 py-1 text-sm font-semibold tabular-nums"
              :class="item.id === season.selected?.id
                ? (item.isCurrent ? 'border-brand-400 bg-action text-white' : 'border-warning-line bg-warning-soft text-warning')
                : 'border-line text-slate-600'"
              @click="season.select(item.id); menuOpen = false"
            >
              {{ item.label }}<span v-if="item.isCurrent" class="ml-1 text-xs font-normal opacity-80">actual</span>
            </button>
          </div>
        </div>
        <div class="mt-2 border-t border-line pt-2">
          <!-- El mismo menú de la cuenta que en la cabecera, con Apariencia e Idioma abriéndose debajo. -->
          <AccountMenuPanel v-if="admin.isActive" inline heading="Administrador" :entries="adminEntries" @done="menuOpen = false" @logout="logoutAdmin">
            <template #avatar><Icon icon="lock" class="h-3.5 w-3.5 text-accent-400" /></template>
          </AccountMenuPanel>
          <AccountMenuPanel
            v-else-if="auth.isAuthenticated && auth.account"
            inline
            :heading="accountHeading"
            :detail="accountDetail"
            :entries="accountEntries"
            @done="menuOpen = false"
            @logout="logout"
          />
          <template v-else>
            <ThemeToggle variant="row" class="mb-2" />
            <RouterLink to="/login" class="btn-ghost w-full" @click="menuOpen = false">Entrar</RouterLink>
            <RouterLink to="/registro" class="btn-primary mt-2 w-full" @click="menuOpen = false">Darme de alta</RouterLink>
          </template>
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
  </div>
</template>
