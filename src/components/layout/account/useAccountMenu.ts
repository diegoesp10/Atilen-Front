import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { AccountMenuEntry } from '@/components/layout/account/types';
import { confirmDialog } from '@/composables/useConfirm';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { useVideoUploadStore } from '@/stores/videoUpload';
import { accountTypeLabels } from '@/utils/format';

/**
 * Lo que lleva el menú de la cuenta, igual en el desplegable de la cabecera (AccountMenu) y en «Más» de la barra de
 * abajo (AccountMenuPanel): quién es, sus opciones y cerrar la sesión, de una cuenta o del administrador.
 */
export function useAccountMenu() {
  const auth = useAuthStore();
  const admin = useAdminSessionStore();
  const route = useRoute();
  const router = useRouter();
  const videoUpload = useVideoUploadStore();

  const teamLabel = computed(() => {
    if (auth.playerSquad) return auth.playerSquad.teamShortName;
    if (auth.isClub) return auth.club ? (auth.club.teams.length === 1 ? '1 equipo' : `${auth.club.teams.length} equipos`) : null;
    const squads = auth.coachSquads;
    if (squads.length === 1) return squads[0]?.teamShortName ?? null;
    return squads.length > 1 ? `${squads.length} plantillas` : null;
  });

  // Arriba el email con el que entra y, debajo, quién es (nombre, tipo de cuenta y su equipo), que es también el título
  // del botón de la cabecera. Sin email en la sesión, quién es va arriba.
  const summary = computed(() =>
    auth.account ? [auth.displayName, accountTypeLabels[auth.account.type], teamLabel.value].filter(Boolean).join(' · ') : '',
  );
  const label = computed(() => `Tu cuenta · ${summary.value}`);
  const heading = computed(() => auth.email ?? summary.value);
  const detail = computed(() => (auth.email ? summary.value : undefined));

  // Sus opciones: «Mi perfil» (técnico y jugador), «Mi suscripción» (club y técnico: todo lo que conlleva su licencia,
  // siempre a mano) y «Configuración» (la del jugador está dentro de «Mi perfil»).
  const entries = computed<AccountMenuEntry[]>(() => [
    ...(auth.profileRoute ? [{ label: 'Mi perfil', to: auth.profileRoute }] : []),
    ...(auth.isClub || auth.isCoach ? [{ label: 'Mi suscripción', to: { name: 'my-subscription' } }] : []),
    { label: 'Configuración', to: { name: 'settings' } },
  ]);

  // El administrador: «Actualizar» (solo en la administración: vuelve a cargar sus datos) y «Configuración» (no tiene
  // perfil). Sin su nombre de usuario.
  const adminEntries = computed<AccountMenuEntry[]>(() => [
    ...(route.name === 'jobs' ? [{ label: 'Actualizar', action: () => admin.requestRefresh() }] : []),
    { label: 'Configuración', to: { name: 'settings' } },
  ]);

  // Con su perfil, su suscripción o la configuración abiertos, lo que abre el menú lleva el color de la marca.
  const profileActive = computed(() => {
    if (route.name === 'settings' || route.name === 'my-subscription') return true;
    if (auth.isPlayer) return route.name === 'my-profile';
    return auth.isCoach && route.name === 'coach' && route.params.coachId === auth.coach?.id;
  });

  // «Cerrar sesión» avisa antes de cerrar: un clic sin querer no echa a nadie. Con un vídeo subiéndose, avisa de que se
  // para (lo recibido se guarda y se continúa eligiendo el mismo archivo).
  async function logout() {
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

  // La sesión de administrador va aparte de la de las cuentas (nunca a la vez) y se cierra igual, preguntando antes.
  async function logoutAdmin() {
    const ok = await confirmDialog({
      title: 'Cerrar la sesión de administrador',
      message: 'Estás cerrando la sesión de administrador. Para volver a entrar tendrás que identificarte de nuevo.',
      confirmLabel: 'Cerrar sesión',
    });
    if (!ok) return;
    admin.end();
    void router.push({ name: 'jobs' });
  }

  return { label, heading, detail, entries, adminEntries, profileActive, logout, logoutAdmin };
}
