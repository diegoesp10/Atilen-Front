import { ref, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import { chargeNotice } from '@/components/licensing/plans';
import { addTeamBlocked, confirmAddTeam, confirmRemoveTeam } from '@/components/licensing/teamBilling';
import { useAuthStore } from '@/stores/auth';
import type { ClubDto, ClubFilialDto } from '@/types/api';

/**
 * Lo que se guarda desde el panel del club, con su aviso de éxito o de error (y los errores de cada campo del
 * formulario): `act`, y abrir la plantilla de un equipo, añadir un filial y quitar un equipo.
 */
export function useClubActions(data: Ref<ClubDto | null>) {
  const auth = useAuthStore();
  const router = useRouter();

  const busy = ref(false);
  const actionError = ref<string | null>(null);
  const notice = ref<string | null>(null);
  const fieldErrors = ref<Record<string, string[]>>({});

  async function act(fn: () => Promise<string | void>) {
    busy.value = true;
    actionError.value = null;
    notice.value = null;
    fieldErrors.value = {};
    try {
      notice.value = (await fn()) || null;
    } catch (e) {
      actionError.value = errorMessage(e);
      if (e instanceof ApiError) fieldErrors.value = e.fieldErrors;
    } finally {
      busy.value = false;
    }
  }

  // El club abre la plantilla de su equipo en la temporada para que su cuerpo técnico trabaje en ella; él la consulta.
  function openSquad(teamId: string) {
    void act(async () => {
      const { squadId } = await api.clubs.openSquad(teamId);
      await auth.refreshAccount();
      await router.push({ name: 'squad', params: { squadId } });
    });
  }

  // --- Equipos del club ---
  // La licencia es del club y cubre el primer equipo y sus filiales: no se vinculan equipos de otros clubes. Si el
  // proveedor publica un filial nuevo del club, aparece aquí para añadirlo. Cada equipo más del primero se paga aparte: antes de vincularlo
  // o quitarlo se dice lo que cuesta y lo que se cobra hoy, y después lo que se ha cobrado.
  // Tras un cambio de equipos, la licencia se vuelve a pedir (cambian los equipos que paga y su espacio).
  const licenseVersion = ref(0);

  async function addFilial(filial: ClubFilialDto) {
    actionError.value = null;
    const status = await api.licensing.status().catch((e: unknown) => {
      actionError.value = errorMessage(e);
      return null;
    });
    if (!status) return;
    const license = status.licenses[0] ?? null;
    if (license && addTeamBlocked(license)) {
      actionError.value = addTeamBlocked(license);
      return;
    }
    if (license && !(await confirmAddTeam(license, status.catalog, filial.teamName))) return;
    void act(async () => {
      const { club: updated, chargedNowCents } = await api.clubs.addTeam(filial.teamId);
      data.value = updated;
      licenseVersion.value++;
      await auth.refreshAccount();
      const charge = license ? chargeNotice(license, chargedNowCents, status.catalog.currency) : '';
      return [`${filial.teamName} ya está cubierto por la licencia del club.`, charge].filter(Boolean).join(' ');
    });
  }

  async function removeTeam(teamId: string, teamName: string) {
    const status = await api.licensing.status().catch(() => null);
    if (!(await confirmRemoveTeam(status?.licenses[0] ?? null, status?.catalog ?? null, teamId, teamName))) return;
    void act(async () => {
      data.value = (await api.clubs.removeTeam(teamId)).club;
      licenseVersion.value++;
      await auth.refreshAccount();
    });
  }

  return { busy, actionError, notice, fieldErrors, act, openSquad, licenseVersion, addFilial, removeTeam };
}
