import { nextTick, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { confirmDialog } from '@/composables/useConfirm';
import { expandPanelOf } from '@/composables/usePanelCollapse';
import type { AppointmentDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { appointmentRequest, emptyAppointmentForm, type AppointmentForm } from './clubHome';

interface AppointmentsOptions {
  /** Guarda con el aviso de éxito o de error de la página (useClubActions). */
  act: (fn: () => Promise<string | void>) => Promise<void>;
  /** Vuelve a pedir el club, con sus nombramientos. */
  reload: () => Promise<unknown>;
}

/**
 * Los nombramientos de los técnicos: el formulario de uno nuevo (y el código del último creado), cambiar la validez de
 * uno (la fila en edición), revocarlo y copiar su código.
 */
export function useAppointments({ act, reload }: AppointmentsOptions) {
  const appointmentForm = ref<AppointmentForm>(emptyAppointmentForm());
  const lastCreated = shallowRef<AppointmentDto | null>(null);

  function createAppointment() {
    void act(async () => {
      lastCreated.value = await api.clubs.createAppointment(appointmentRequest(appointmentForm.value));
      appointmentForm.value.coachName = '';
      appointmentForm.value.email = '';
      appointmentForm.value.validUntil = '';
      await reload();
    });
  }

  /** «Nombrar» desde la cabecera de un equipo: el formulario con ese equipo ya elegido, a la vista y listo para escribir. */
  async function appointFor(teamId: string) {
    appointmentForm.value.teamId = teamId;
    // El formulario puede estar plegado: se abre antes de llevar el foco a él.
    expandPanelOf(document.getElementById('ap-name'));
    await nextTick();
    const name = document.getElementById('ap-name');
    name?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    name?.focus({ preventScroll: true });
  }

  const editingId = ref<string | null>(null);
  const editValidUntil = ref('');

  function startEdit(appointment: AppointmentDto) {
    editingId.value = appointment.id;
    editValidUntil.value = appointment.validUntil;
  }

  function saveValidity(appointment: AppointmentDto) {
    void act(async () => {
      await api.clubs.updateAppointment(appointment.id, editValidUntil.value);
      editingId.value = null;
      await reload();
      return `Nombramiento de ${appointment.coachName} válido hasta ${formatDate(editValidUntil.value)}.`;
    });
  }

  async function revoke(appointment: AppointmentDto) {
    if (!(await confirmDialog({ title: `Revocar el nombramiento de ${appointment.coachName}`, message: 'Si ya lo canjeó, saldrá del cuerpo técnico de la plantilla.', confirmLabel: 'Revocar', danger: true }))) return;
    void act(async () => {
      await api.clubs.revokeAppointment(appointment.id);
      if (lastCreated.value?.id === appointment.id) lastCreated.value = null;
      await reload();
      return 'Nombramiento revocado.';
    });
  }

  // El código copiado hace un momento (el del último creado o el de una fila), con su «Copiado».
  const copied = ref<string | null>(null);
  async function copyCode(appointment: AppointmentDto) {
    if (!appointment.accessCode) return;
    try {
      await navigator.clipboard.writeText(appointment.accessCode);
      copied.value = appointment.id;
      setTimeout(() => (copied.value = null), 2000);
    } catch {
      /* portapapeles no disponible: el código queda visible */
    }
  }

  return { appointmentForm, lastCreated, createAppointment, appointFor, editingId, editValidUntil, startEdit, saveValidity, revoke, copied, copyCode };
}
