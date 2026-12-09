import type { ChoiceOption } from '@/components/ui/choice';
import type { InjuryFormPlayer } from '@/components/squads/InjuryFormModal.vue';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import type {
  AttendanceInput,
  AttendanceStatus,
  InjuryOccasionDto,
  Position,
  TrainingAttendanceDto,
  TrainingCatalogDto,
  TrainingItemInput,
  TrainingKind,
  TrainingRequest,
  TrainingSessionDto,
  TrialPlayerDto,
} from '@/types/api';
import { attendanceStatusLabels, formatDate, formatDurationMinutes, formatTime, positionLabels, toDateKey } from '@/utils/format';

// Reglas de una sesión de entrenamiento que no dependen de la pantalla: los borradores que se editan aparte de lo
// guardado, qué impide guardar los ejercicios, qué respuestas caben en cada momento y a quién se puede apuntar a prueba.

/** Los datos de la sesión tal y como se editan: día y hora por separado. */
export interface SessionDetailsDraft {
  kind: TrainingKind;
  title: string;
  date: string;
  time: string;
  durationMinutes: number;
  location: string;
  notes: string;
}

export const emptyDetails = (): SessionDetailsDraft => ({ kind: 'Season', title: '', date: '', time: '', durationMinutes: 90, location: '', notes: '' });

/** Una línea de la lista, de la plantilla (squadPlayerId) o a prueba (trialPlayerId). */
export const keyOf = (a: { squadPlayerId: string | null; trialPlayerId: string | null }) => a.squadPlayerId ?? a.trialPlayerId ?? '';

export const toInputs = (s: TrainingSessionDto): TrainingItemInput[] =>
  s.items.map((i) => ({ exerciseId: i.exerciseId, name: i.name, type: i.type, durationMinutes: i.durationMinutes, notes: i.notes, positions: [...i.positions] }));

export const attendanceInputsOf = (s: TrainingSessionDto): AttendanceInput[] =>
  s.attendance.map((a) => ({ squadPlayerId: a.squadPlayerId, trialPlayerId: a.trialPlayerId, status: a.status, reason: a.reason }));

export function detailsOf(s: TrainingSessionDto): SessionDetailsDraft {
  const starts = new Date(s.startsAt);
  return {
    kind: s.kind,
    title: s.title,
    date: toDateKey(starts),
    time: `${String(starts.getHours()).padStart(2, '0')}:${String(starts.getMinutes()).padStart(2, '0')}`,
    durationMinutes: s.durationMinutes,
    location: s.location ?? '',
    notes: s.notes ?? '',
  };
}

/** Lo que se manda al guardar los datos: con ejercicios guardados la sesión dura lo que suman, no lo que se escriba. */
export function detailsRequest(details: SessionDetailsDraft, s: TrainingSessionDto, items: TrainingItemInput[], savedWithItems: boolean): TrainingRequest {
  return {
    kind: details.kind,
    title: details.title.trim() || null,
    startsAt: new Date(`${details.date}T${details.time || '00:00'}`).toISOString(),
    durationMinutes: savedWithItems ? s.plannedMinutes : details.durationMinutes,
    location: details.location.trim() || null,
    notes: details.notes.trim() || null,
    items,
    repeatWeekdays: [],
    repeatUntil: null,
  };
}

/** Por qué no se pueden guardar todavía los ejercicios: alguno sin descripción o una duración total fuera de lo permitido. */
export function itemsProblemOf(items: TrainingItemInput[], catalog: TrainingCatalogDto | null) {
  const unnamed = items.flatMap((item, i) => (item.name.trim() ? [] : [i + 1]));
  if (unnamed.length) return unnamed.length === 1 ? `El ejercicio ${unnamed[0]} no tiene descripción.` : `Los ejercicios ${unnamed.join(', ')} no tienen descripción.`;
  const total = items.reduce((sum, i) => sum + (i.durationMinutes || 0), 0);
  const min = catalog?.minDurationMinutes ?? 15;
  const max = catalog?.maxDurationMinutes ?? 300;
  if (items.length && (total < min || total > max))
    return `Los ejercicios suman ${formatDurationMinutes(total)} y una sesión tiene que durar entre ${formatDurationMinutes(min)} y ${formatDurationMinutes(max)}: ajusta sus minutos.`;
  return null;
}

// Antes de empezar se cuenta con venir o se avisa de que se falta; acabada, solo vino o faltó; durante, todo.
export function statusOptionsOf(s: TrainingSessionDto | null): ChoiceOption<AttendanceStatus>[] {
  const statuses: AttendanceStatus[] = s?.finished ? ['Attended', 'Missed'] : s?.started ? ['Expected', 'WillMiss', 'Attended', 'Missed'] : ['Expected', 'WillMiss'];
  return statuses.map((value) => ({ value, label: attendanceStatusLabels[value] }));
}

/** Los jugadores a prueba que se pueden apuntar: los que siguen a prueba y aún no están en esta sesión. */
export function trialCandidatesOf(trialPlayers: TrialPlayerDto[], s: TrainingSessionDto | null): SelectOption[] {
  const inSession = new Set((s?.attendance ?? []).map((a) => a.trialPlayerId).filter((id): id is string => id !== null));
  return trialPlayers
    .filter((t) => !t.promotedSquadPlayerId && !inSession.has(t.id))
    .map((t) => ({ value: t.id, label: t.fullName, hint: t.sessions ? `${t.sessions} ${t.sessions === 1 ? 'sesión' : 'sesiones'}` : 'Sin sesiones todavía' }));
}

export const positionOptions: SelectOption[] = (Object.keys(positionLabels) as Position[]).map((p) => ({ value: p, label: positionLabels[p] }));

/** Cuándo contestó él mismo (voy o no podré ir), para el doble check de su línea. */
export function answeredAtOf(saved: TrainingAttendanceDto | undefined) {
  const at = saved?.respondedAt;
  return at ? `${formatDate(at)} a las ${formatTime(at)}` : null;
}

/** Lesionado con un parte de ese mismo día que no dice dónde: puede que fuera en esta sesión. */
export function maybeInjuredHere(saved: TrainingAttendanceDto | undefined, sessionDay: string) {
  const injury = saved?.injury;
  return (saved?.injured ?? false) && !!injury && !injury.occasion && injury.startedOn === sessionDay;
}

export const sessionOccasion = (s: TrainingSessionDto): InjuryOccasionDto => ({ kind: 'Training', id: s.id, day: toDateKey(new Date(s.startsAt)), label: s.title });

// Se elige entre los de la plantilla que estaban en la sesión: el que no vino no pudo lesionarse en ella.
export function injuryCandidatesOf(s: TrainingSessionDto, photos: Record<string, string | null>): InjuryFormPlayer[] {
  return s.attendance
    .filter((a) => a.squadPlayerId && !a.injured && !a.left && !a.injuredHere)
    .map((a) => ({
      id: a.squadPlayerId!,
      fullName: a.playerName,
      photoUrl: photos[a.squadPlayerId!] ?? null,
      unavailable: a.status === 'Missed' || a.status === 'WillMiss' ? 'no vino: si vino, cámbialo antes en la asistencia' : null,
    }));
}
