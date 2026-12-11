import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { buildNavLinks, isLinkActive, splitTabBar, type NavAccount, type NavLink } from '@/components/layout/nav/mainNav';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';

/** Los apartados de la sesión abierta: los de la cabecera, el reparto de la barra de abajo y cuál es la página abierta. */
export function useMainNav() {
  const auth = useAuthStore();
  const admin = useAdminSessionStore();
  const route = useRoute();

  const account = computed<NavAccount | null>(() => {
    if (auth.isClub) return 'club';
    if (auth.isCoach) return 'coach';
    return auth.isPlayer ? 'player' : null;
  });

  const links = computed(() =>
    buildNavLinks({
      account: account.value,
      admin: admin.isActive && !auth.isAuthenticated,
      independent: auth.isIndependent,
      playerSquadId: auth.playerSquad?.squadId ?? null,
    }),
  );
  const headerLinks = computed(() => links.value.filter((link) => !link.tabBarOnly));
  const tabBar = computed(() => splitTabBar(links.value));
  const isActive = (link: NavLink) => isLinkActive(link, route.path);

  return { headerLinks, tabBar, isActive };
}
