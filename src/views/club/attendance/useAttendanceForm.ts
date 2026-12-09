import { computed, reactive, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import { centsToEuros } from '@/components/passes/passes';
import { confirmDialog } from '@/composables/useConfirm';
import type { ClubAttendanceDto, MatchAttendanceDto } from '@/types/attendance';
import { fixture, lineAmount, lineCents, lineInvalid, MAX_COUNT, MAX_TICKET_TYPES, number, parseCount, type TicketLine } from './clubAttendance';

/**
 * Apuntar o corregir a mano la taquilla de un partido (con la taquilla cerrada). El formulario se rellena cada vez que
 * llega un partido en `editing`; al guardar o borrar, `done` recibe la fila al día y el aviso para la página.
 */
export function useAttendanceForm(
  editing: Ref<MatchAttendanceDto | null>,
  lastTickets: Ref<ClubAttendanceDto['lastTickets']>,
  done: (row: MatchAttendanceDto, notice: string) => void,
) {
  let nextKey = 0;
  const form = reactive({ free: '', notes: '', lines: [] as TicketLine[] });
  const formError = ref<string | null>(null);
  const formStale = ref(false);
  const busy = ref(false);

  function openCorrection(m: MatchAttendanceDto) {
    formError.value = null;
    formStale.value = false;
    form.free = m.recorded ? String(m.freeEntries) : '';
    form.notes = m.notes ?? '';
    // Sin apuntar: los tipos preparados o los de la última taquilla, con las vendidas por rellenar.
    const proposal = m.tickets.length
      ? m.tickets.map((t) => ({ key: nextKey++, id: t.id, name: t.name, price: centsToEuros(t.priceCents), sold: m.recorded ? String(t.sold) : '' }))
      : lastTickets.value.map((t) => ({ key: nextKey++, id: null, name: t.name, price: centsToEuros(t.priceCents), sold: '' }));
    form.lines = proposal.length || m.recorded ? proposal : [{ key: nextKey++, id: null, name: 'General', price: '', sold: '' }];
  }
  watch(editing, (m) => m && openCorrection(m), { immediate: true });

  function addLine() {
    if (form.lines.length < MAX_TICKET_TYPES) form.lines.push({ key: nextKey++, id: null, name: '', price: '', sold: '' });
  }

  const formTotals = computed(() => {
    const tickets = form.lines.reduce((sum, l) => sum + (parseCount(l.sold) ?? 0), 0);
    return {
      tickets,
      people: tickets + (parseCount(form.free) ?? 0),
      revenue: form.lines.reduce((sum, l) => sum + (lineAmount(l) ?? 0), 0),
    };
  });
  const freeInvalid = computed(() => parseCount(form.free) === undefined);

  async function save() {
    const m = editing.value;
    if (!m) return;
    const free = parseCount(form.free);
    if (free === undefined) return void (formError.value = `Las personas sin entrada son un número entero, de 0 a ${number(MAX_COUNT)}.`);
    // Una línea sin nombre ni nada escrito no cuenta; con algo escrito y sin nombre, se pide el nombre.
    const lines = form.lines.filter((l) => l.name.trim() || l.price.trim() || l.sold.trim() || l.id !== null);
    const tickets = [];
    for (const line of lines) {
      const invalid = lineInvalid(line);
      if (!line.name.trim() || invalid.name) return void (formError.value = 'Cada tipo de entrada necesita un nombre (60 letras como mucho).');
      if (invalid.price) return void (formError.value = `El precio de «${line.name.trim()}» no es válido: en euros, con hasta dos decimales y 1.000 € como mucho.`);
      if (invalid.sold) return void (formError.value = `Las vendidas de «${line.name.trim()}» son un número entero, de 0 a ${number(MAX_COUNT)}.`);
      tickets.push({ id: line.id, name: line.name.trim(), priceCents: lineCents(line) ?? 0, sold: parseCount(line.sold) ?? 0 });
    }
    const names = tickets.map((t) => t.name.toLocaleLowerCase('es'));
    if (new Set(names).size !== names.length) return void (formError.value = 'Hay dos tipos de entrada con el mismo nombre: júntalos en una línea o cámbiale el nombre a uno.');

    busy.value = true;
    formError.value = null;
    formStale.value = false;
    try {
      const updated = await api.attendance.record(m.matchId, { freeEntries: free ?? 0, tickets, notes: form.notes.trim() || null, stamp: m.stamp });
      done(updated, `Taquilla de ${fixture(updated)} guardada.`);
    } catch (e) {
      formError.value = errorMessage(e);
      formStale.value = e instanceof ApiError && e.code === 'attendance.changed';
    } finally {
      busy.value = false;
    }
  }

  async function remove() {
    const m = editing.value;
    if (!m?.recorded) return;
    const ok = await confirmDialog({
      title: 'Borrar la taquilla',
      message: `Se borran las personas, las entradas, las notas y lo contado en la puerta de ${fixture(m)}. No se puede deshacer.`,
      confirmLabel: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    busy.value = true;
    try {
      done(await api.attendance.remove(m.matchId), `Taquilla de ${fixture(m)} borrada.`);
    } catch (e) {
      formError.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  return { form, formError, formStale, busy, addLine, formTotals, freeInvalid, save, remove };
}
