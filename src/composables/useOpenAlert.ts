import { useRouter } from 'vue-router';
import { useAlertsStore } from '@/stores/alerts';
import type { AlertDto } from '@/types/api';
import { alertTarget } from '@/utils/alertKinds';

/**
 * Abrir un aviso del servidor, desde la campanita o desde la página «Avisos»: queda leído y lleva a lo que avisa (la
 * convocatoria, la sanción, el pase...) o, si no lleva a ninguna página, a él mismo en «Avisos».
 */
export function useOpenAlert() {
  const store = useAlertsStore();
  const router = useRouter();

  return async function openAlert(alert: AlertDto) {
    // Marcarlo como leído no frena la navegación: si falla, sigue sin leer y se reintenta la próxima vez.
    if (!alert.read) void store.markRead(alert.id).catch(() => {});
    await router.push(alertTarget(alert));
  };
}
