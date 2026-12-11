<script setup lang="ts">
import { computed } from 'vue';
import AccountMenuPanel from '@/components/layout/account/AccountMenuPanel.vue';
import { useAccountMenu } from '@/components/layout/account/useAccountMenu';
import type { NavLink } from '@/components/layout/nav/mainNav';
import ThemeToggle from '@/components/layout/ThemeToggle.vue';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { useSeasonStore } from '@/stores/season';

// «Más», la hoja que sube de la barra de abajo: los apartados que no caben en ella y, si no están en la cabecera
// (`tucked`), la temporada y la cuenta (el mismo menú que en la cabecera del escritorio, con Apariencia e Idioma
// abriéndose debajo). Sin sesión, la configuración, el tema y, si en la cabecera no cabe, «Darme de alta». Lo que se
// elige la cierra.
defineProps<{
  links: readonly NavLink[];
  isActive: (link: NavLink) => boolean;
  /** La temporada y la cuenta no están en la cabecera y van aquí. */
  tucked: boolean;
  /** «Darme de alta» no cabe en la cabecera y va aquí. */
  signup: boolean;
}>();
const emit = defineEmits<{ close: [] }>();

const auth = useAuthStore();
const admin = useAdminSessionStore();
const season = useSeasonStore();
const { heading, detail, entries, adminEntries, logout: logoutAccount, logoutAdmin } = useAccountMenu();

const guest = computed(() => !auth.isAuthenticated && !admin.isActive);
const close = () => emit('close');

function chooseSeason(id: string) {
  season.select(id);
  close();
}

function logout() {
  close();
  void (admin.isActive ? logoutAdmin() : logoutAccount());
}
</script>

<template>
  <section
    id="tab-bar-more"
    class="fixed inset-x-0 bottom-[var(--tab-bar-h,0px)] z-45 mx-auto max-h-[calc(100dvh-var(--tab-bar-h,0px)-var(--safe-top)-4rem)] max-w-xl overflow-y-auto overscroll-contain rounded-t-2xl border border-b-0 border-line bg-surface pt-2 pr-[calc(0.75rem+var(--safe-right))] pb-3 pl-[calc(0.75rem+var(--safe-left))] shadow-card"
    role="dialog"
    aria-labelledby="tab-bar-more-title"
  >
    <h2 id="tab-bar-more-title" class="sr-only">Más</h2>

    <!-- Tres bloques separados por una raya: apartados, temporada y cuenta (los que haya). -->
    <div class="divide-y divide-line *:py-2 *:first:pt-0 *:last:pb-0">
      <nav v-if="links.length || guest" aria-label="Más apartados">
        <ul>
          <li v-for="link in links" :key="link.to">
            <RouterLink
              :to="link.to"
              class="menu-item font-semibold"
              :class="isActive(link) ? 'bg-brand-500/15 text-brand-500 hover:text-brand-500' : ''"
              :aria-current="isActive(link) ? 'page' : undefined"
              @click="close"
            >
              <Icon :icon="link.icon" class="h-4 w-4 shrink-0" :class="isActive(link) ? '' : 'text-slate-500'" />{{ link.label }}
            </RouterLink>
          </li>
          <!-- Sin sesión, la configuración (el tema, también «Como el sistema»); con ella, va en el menú de la cuenta. -->
          <li v-if="guest">
            <RouterLink :to="{ name: 'settings' }" class="menu-item font-semibold" @click="close">
              <Icon icon="gear" class="h-4 w-4 shrink-0 text-slate-500" />Configuración
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div v-if="tucked && season.seasons.length" class="px-3">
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
            @click="chooseSeason(item.id)"
          >
            {{ item.label }}<span v-if="item.isCurrent" class="ml-1 text-xs font-normal opacity-80">actual</span>
          </button>
        </div>
      </div>

      <div v-if="tucked || (guest && signup)">
        <AccountMenuPanel v-if="admin.isActive" inline heading="Administrador" :entries="adminEntries" @done="close" @logout="logout">
          <template #avatar><Icon icon="lock" class="h-3.5 w-3.5 text-accent-400" /></template>
        </AccountMenuPanel>
        <AccountMenuPanel
          v-else-if="auth.isAuthenticated && auth.account"
          inline
          :heading="heading"
          :detail="detail"
          :entries="entries"
          @done="close"
          @logout="logout"
        />
        <template v-else>
          <ThemeToggle v-if="tucked" variant="row" />
          <RouterLink v-if="signup" to="/registro" class="btn-primary mt-2 w-full first:mt-0" @click="close">Darme de alta</RouterLink>
        </template>
      </div>
    </div>
  </section>
</template>
