import { watch } from 'vue';
import { useAccountNoticesStore } from '@/stores/accountNotices';
import { useAlertsStore } from '@/stores/alerts';

const MAX_SHOWN = 99;
const BADGE = /^\(\d+\+?\) /;

/** El título con los avisos sin leer delante, «(3) Atilen», o sin nada si no hay; el número anterior se cambia, no se suma. */
export function badgedTitle(title: string, unread: number): string {
  const base = title.replace(BADGE, '');
  if (unread <= 0) return base;
  return `(${unread > MAX_SHOWN ? `${MAX_SHOWN}+` : unread}) ${base}`;
}

// Con la app instalada, el número en su icono (barra de tareas, dock, pantalla de inicio). Donde no lo hay, nada.
function showOnAppIcon(unread: number) {
  if (!('setAppBadge' in navigator)) return;
  const change = unread > 0 ? navigator.setAppBadge(unread) : navigator.clearAppBadge();
  void change.catch(() => undefined);
}

/**
 * Los avisos sin leer de la campanita, también fuera de la página, como en las redes sociales: en el título de la
 * pestaña y en el icono de la app instalada. El mismo número que la campanita: los del servidor y los de la cuenta
 * (verificarla...) que aún no se han visto. Sin sesión (o como administrador, que no tiene campanita) no hay ninguno.
 */
export function useUnreadBadge() {
  const alerts = useAlertsStore();
  const notices = useAccountNoticesStore();
  watch(() => alerts.unread + notices.unseenCount, (unread) => {
    document.title = badgedTitle(document.title, unread);
    showOnAppIcon(unread);
  }, { immediate: true });
}
