import type { ReviewPlayer } from '@/components/trainings/CallUpReviewModal.vue';
import { positionOrder } from '@/composables/usePositionGrouping';
import type { CallUpEntryDto, MatchCallUpDto, Position } from '@/types/api';
import { warnedDiscipline } from '@/utils/discipline';
import { formatKickoff, positionLabels, positionShortLabels, toDateKey } from '@/utils/format';

// Reglas de la convocatoria de un partido que no dependen de la pantalla: quién puede ir, la cita guardada, los filtros
// del cuerpo técnico, los grupos por posición y la entrega (un check y doble check, como en un chat).

/** A cuántos se convoca como mínimo y como máximo cuando el número se dice en cada convocatoria. */
export const SIZE_MIN = 7;
export const SIZE_MAX = 30;
export const sizeValid = (n: number | null) => n !== null && Number.isInteger(n) && n >= SIZE_MIN && n <= SIZE_MAX;

/** La cita tal y como se edita: día y hora por separado, un campo de la liga o un sitio escrito a mano, y las notas. */
export interface MeetDraft {
  date: string;
  time: string;
  groundId: string | null;
  place: string;
  notes: string;
}

const timeOf = (at: Date) => `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;

/** La cita guardada, en la forma en que se edita. */
export function savedMeet(dto: MatchCallUpDto): MeetDraft {
  const at = dto.meetAt ? new Date(dto.meetAt) : null;
  return { date: at ? toDateKey(at) : '', time: at ? timeOf(at) : '', groundId: dto.meetGround?.id ?? null, place: dto.meetPlace ?? '', notes: dto.notes ?? '' };
}

// No puede ir quien está lesionado el día del partido o sancionado para este partido.
export const blocked = (e: CallUpEntryDto) => e.injured || e.suspended;
// Quien se puede convocar: ni lesionado, ni sancionado, ni de baja.
export const selectable = (e: CallUpEntryDto) => !blocked(e) && !e.left;
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export function blockedTitle(e: CallUpEntryDto) {
  if (e.suspended) return `Sancionado para este partido${e.suspension ? ` (${lowerFirst(e.suspension.reason)})` : ''}: no puede ir convocado`;
  if (e.injured) return 'Lesionado el día del partido: no puede ir convocado';
  return undefined;
}

/** Por qué ya no hay convocatoria que hacer con el partido empezado (o aplazado o cancelado) y sin nada enviado. */
export function closedCallUpText(dto: MatchCallUpDto | null) {
  if (!dto) return '';
  if (dto.match.status === 'Postponed')
    return dto.canEdit ? 'Cuando tenga fecha nueva podrás preparar la convocatoria.' : 'Cuando tenga fecha nueva, el cuerpo técnico podrá preparar la convocatoria.';
  if (dto.match.status === 'Cancelled') return 'No hay convocatoria que hacer.';
  if (dto.canEdit && dto.id) return 'La convocatoria se quedó en borrador sin enviar y ya no se puede enviar ni cambiar.';
  if (dto.canEdit) return 'No se hizo convocatoria en la app y ya no se puede hacer: se cierra al empezar el partido.';
  return 'El cuerpo técnico no envió convocatoria en la app para este partido.';
}

/**
 * Los avisos de la lista: convocados en lo enviado que no pueden ir (lesionados el día del partido y sancionados),
 * cuántos sancionados hay y los apercibidos (cuatro amarillas del ciclo, así que una más en este partido les deja sin el
 * siguiente de liga; con el partido empezado ya no se avisa).
 */
export function squadWarnings(dto: MatchCallUpDto | null) {
  const entries = dto?.entries ?? [];
  return {
    calledInjured: entries.filter((e) => e.called && e.injured && !e.suspended),
    calledSuspended: entries.filter((e) => e.called && e.suspended),
    suspendedCount: entries.filter((e) => e.suspended).length,
    warned: dto?.closed ? [] : entries.filter((e) => e.warned && !e.left),
  };
}

// Para el cuerpo técnico, con la convocatoria enviada: de un vistazo, quién la ha abierto, quién ha respondido (firmado
// si va, «Enterado» si no) y a quién le falta firmar. Son las mismas cuentas que «Entrega» y «Firmas».
export type CallUpFilter = 'all' | 'seen' | 'responded' | 'pending';
export const filterTests: Record<Exclude<CallUpFilter, 'all'>, (e: CallUpEntryDto) => boolean> = {
  seen: (e) => !!e.seenAt,
  responded: (e) => (e.called && e.response === 'Confirmed') || (!e.called && e.response === 'Acknowledged'),
  pending: (e) => e.called && e.response === 'Pending',
};

export function filterOptionsOf(entries: CallUpEntryDto[]) {
  const count = (key: Exclude<CallUpFilter, 'all'>) => entries.filter(filterTests[key]).length;
  return [
    { key: 'all' as const, label: 'Todos', icon: null, count: entries.length, title: 'Toda la plantilla', empty: '' },
    { key: 'seen' as const, label: 'La han visto', icon: 'check-double', count: count('seen'), title: 'Los que han abierto la convocatoria (doble check verde)', empty: 'Todavía no la ha abierto nadie' },
    { key: 'responded' as const, label: 'Han respondido', icon: null, count: count('responded'), title: 'Convocados que la han firmado y no convocados que han dado el «Enterado»', empty: 'Todavía no ha respondido nadie' },
    { key: 'pending' as const, label: 'Sin firmar', icon: null, count: count('pending'), title: 'Convocados que todavía no la han firmado', empty: 'Ya la han firmado todos los convocados' },
  ];
}

// Un filtro que no enseñaría a nadie no se puede elegir (salvo el que ya está puesto) y dice por qué.
export function filterChoicesOf(options: ReturnType<typeof filterOptionsOf>, current: CallUpFilter) {
  return options.map((o) => {
    const empty = o.key !== 'all' && o.count === 0;
    return { value: o.key, label: o.label, icon: o.icon ?? undefined, count: o.count, disabled: empty && current !== o.key, title: empty ? o.empty : o.title };
  });
}

/** Un grupo de la lista: una posición, «De baja» o, sin agrupar, todos sin título; con cuántos van convocados. */
export interface CallUpGroup {
  key: string;
  label: string;
  short: string;
  entries: CallUpEntryDto[];
  called: number;
}

/** Por posición, como en la plantilla: en el orden del campo y solo las que tienen a alguien. */
export function positionGroupsOf(
  list: CallUpEntryDto[],
  positionOf: Record<string, Position | null>,
  calledIn: (entries: CallUpEntryDto[]) => number,
): CallUpGroup[] {
  return positionOrder
    .map((p) => {
      const entries = list.filter((e) => (positionOf[e.squadPlayerId] ?? null) === p);
      return { key: p ?? 'none', label: p ? `${positionLabels[p]}s` : 'Sin posición', short: p ? positionShortLabels[p] : 'S/P', entries, called: calledIn(entries) };
    })
    .filter((g) => g.entries.length > 0);
}

/** Un jugador tal y como lo enseña el repaso antes de enviar. */
export const reviewPlayerOf = (e: CallUpEntryDto, photoUrl: string | null): ReviewPlayer => ({
  id: e.squadPlayerId,
  name: e.playerName,
  shirtNumber: e.shirtNumber,
  photoUrl,
  linked: e.linked,
  injured: e.injured,
  suspended: e.suspended,
  discipline: warnedDiscipline(e),
});

// Enviada (un check) y vista (doble check verde), como en un chat. La firma va aparte.
export type Delivery = 'seen' | 'sent' | 'none';
export function delivery(e: CallUpEntryDto): Delivery {
  if (e.seenAt) return 'seen';
  if (e.sentAt) return 'sent';
  return 'none';
}
export function deliveryTitle(e: CallUpEntryDto) {
  if (e.seenAt) return `Vista el ${formatKickoff(e.seenAt)}`;
  if (e.sentAt) return `Enviada el ${formatKickoff(e.sentAt)}; todavía no la ha abierto`;
  return e.linked ? 'Pendiente de enviar' : 'Sin cuenta en la app: no le llega';
}
