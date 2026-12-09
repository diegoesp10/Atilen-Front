import { computed, ref, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { boxOfficeDevice } from '@/utils/boxOfficeStorage';
import type { BoxOfficeDto, ClubAttendanceDto, MatchAttendanceDto, TicketTypeInput } from '@/types/attendance';
import { fixture, liveLink } from './clubAttendance';

/**
 * La taquilla en directo de un partido desde la página del club: iniciar la recaudación o preparar las entradas (tipos y
 * precios), volver a abrirla y el enlace de la puerta. `notice` es el aviso de la página; `run`, volver a cargarla.
 */
export function useBoxOfficeActions(attendance: Ref<ClubAttendanceDto | null>, run: () => Promise<unknown>, notice: Ref<string | null>) {
  const router = useRouter();

  // --- Iniciar la recaudación o preparar las entradas: tipos y precios ---
  type TicketsMode = 'start' | 'prepare';
  const ticketsMode = ref<TicketsMode | null>(null);
  const ticketsMatch = ref<MatchAttendanceDto | null>(null);
  const ticketsBusy = ref(false);
  const ticketsError = ref<string | null>(null);
  // Los tipos ya preparados del partido; si no hay, los de la última taquilla (lo normal es que se repitan).
  const ticketsInitial = computed(() => {
    const m = ticketsMatch.value;
    if (!m) return [];
    if (m.tickets.length) return m.tickets.map((t) => ({ id: t.id, name: t.name, priceCents: t.priceCents }));
    return (attendance.value?.lastTickets ?? []).map((t) => ({ id: null, name: t.name, priceCents: t.priceCents }));
  });
  const ticketsLocked = computed(() => (ticketsMatch.value?.tickets ?? []).filter((t) => t.sold > 0).map((t) => t.id));

  function openTickets(m: MatchAttendanceDto, mode: TicketsMode) {
    ticketsMatch.value = m;
    ticketsMode.value = mode;
    ticketsError.value = null;
  }

  async function confirmTickets(tickets: TicketTypeInput[]) {
    const m = ticketsMatch.value;
    if (!m || !ticketsMode.value) return;
    ticketsBusy.value = true;
    ticketsError.value = null;
    try {
      if (ticketsMode.value === 'start') {
        await api.boxOffice.open({ kind: 'club', matchId: m.matchId }, boxOfficeDevice(), tickets);
        ticketsMode.value = null;
        await router.push(liveLink(m));
        return;
      }
      await api.boxOffice.setTickets(m.matchId, tickets);
      ticketsMode.value = null;
      notice.value = `Entradas de ${fixture(m)} preparadas: el día del partido solo queda iniciar la recaudación.`;
      await run();
    } catch (e) {
      ticketsError.value = errorMessage(e);
    } finally {
      ticketsBusy.value = false;
    }
  }

  const reopening = ref(false);
  const actionError = ref<string | null>(null);
  async function reopen(m: MatchAttendanceDto) {
    reopening.value = true;
    actionError.value = null;
    try {
      await api.boxOffice.open({ kind: 'club', matchId: m.matchId }, boxOfficeDevice());
      await router.push(liveLink(m));
    } catch (e) {
      actionError.value = errorMessage(e);
    } finally {
      reopening.value = false;
    }
  }

  // --- El enlace de la puerta ---
  const door = ref<BoxOfficeDto | null>(null);
  const doorMatch = ref<MatchAttendanceDto | null>(null);
  const doorBusy = ref(false);
  const doorError = ref<string | null>(null);
  async function openDoor(m: MatchAttendanceDto) {
    doorMatch.value = m;
    doorError.value = null;
    doorBusy.value = true;
    try {
      door.value = await api.boxOffice.get({ kind: 'club', matchId: m.matchId }, boxOfficeDevice());
    } catch (e) {
      actionError.value = errorMessage(e);
      doorMatch.value = null;
    } finally {
      doorBusy.value = false;
    }
  }
  async function changeDoor(action: 'create' | 'remove') {
    const m = doorMatch.value;
    if (!m) return;
    doorBusy.value = true;
    doorError.value = null;
    try {
      door.value = action === 'create' ? await api.boxOffice.createDoorLink(m.matchId) : await api.boxOffice.removeDoorLink(m.matchId);
      void run();
    } catch (e) {
      doorError.value = errorMessage(e);
    } finally {
      doorBusy.value = false;
    }
  }
  function closeDoor() {
    doorMatch.value = null;
    door.value = null;
  }
  function prepareFromDoor() {
    const m = doorMatch.value;
    closeDoor();
    if (m) openTickets(m, 'prepare');
  }

  return {
    ticketsMode, ticketsMatch, ticketsBusy, ticketsError, ticketsInitial, ticketsLocked, openTickets, confirmTickets,
    reopening, actionError, reopen,
    door, doorMatch, doorBusy, doorError, openDoor, changeDoor, closeDoor, prepareFromDoor,
  };
}
