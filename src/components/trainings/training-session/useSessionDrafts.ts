import { computed, ref, type Ref } from 'vue';
import type { AttendanceInput, AttendanceStatus, TrainingAttendanceDto, TrainingCatalogDto, TrainingItemInput, TrainingSessionDto } from '@/types/api';
import { attendanceInputsOf, detailsOf, emptyDetails, itemsProblemOf, keyOf, toInputs, type SessionDetailsDraft } from './trainingSession';

/**
 * Los borradores de una sesión que se editan aparte de lo guardado: los datos, los ejercicios y la asistencia. Sabe si
 * hay cambios sin guardar, por qué no se pueden guardar todavía los ejercicios y cómo pasar lista (de uno en uno o a
 * todos). take pone la sesión guardada y vuelve a empezar los borradores.
 */
export function useSessionDrafts(session: Ref<TrainingSessionDto | null>, catalog: () => TrainingCatalogDto | null) {
  const details = ref<SessionDetailsDraft>(emptyDetails());
  const items = ref<TrainingItemInput[]>([]);
  const attendance = ref<AttendanceInput[]>([]);

  const lineOf = (key: string): TrainingAttendanceDto | undefined => session.value?.attendance.find((a) => keyOf(a) === key);
  // Lesionado ese día: no entrena, así que no se le pasa lista (ni entra al marcar a todos).
  const injured = (a: AttendanceInput) => lineOf(keyOf(a))?.injured ?? false;

  const itemsDirty = computed(() => session.value !== null && JSON.stringify(items.value) !== JSON.stringify(toInputs(session.value)));
  // Con ejercicios guardados la sesión dura lo que suman; los minutos solo se escriben en una sesión sin ejercicios.
  const savedWithItems = computed(() => (session.value?.items.length ?? 0) > 0);
  const itemsTotal = computed(() => items.value.reduce((sum, i) => sum + (i.durationMinutes || 0), 0));
  const itemsProblem = computed(() => itemsProblemOf(items.value, catalog()));
  const attendanceDirty = computed(() => session.value !== null && attendance.value.some((a) => {
    const saved = lineOf(keyOf(a));
    return saved && (saved.status !== a.status || (saved.reason ?? '') !== (a.reason ?? ''));
  }));

  function take(s: TrainingSessionDto) {
    session.value = s;
    items.value = toInputs(s);
    attendance.value = attendanceInputsOf(s);
    details.value = detailsOf(s);
  }

  // Pone la sesión recién pedida sin perder lo que se estaba cambiando (la asistencia, los ejercicios y, si se están
  // editando, los datos).
  function retake(fresh: TrainingSessionDto, keepDetails: boolean) {
    const drafts = {
      attendance: attendanceDirty.value ? attendance.value : null,
      items: itemsDirty.value ? items.value : null,
      details: keepDetails ? details.value : null,
    };
    take(fresh);
    if (drafts.attendance) {
      const kept = new Map(drafts.attendance.map((a) => [keyOf(a), a]));
      attendance.value = attendance.value.map((a) => kept.get(keyOf(a)) ?? a);
    }
    if (drafts.items) items.value = drafts.items;
    if (drafts.details) details.value = drafts.details;
  }

  function setStatus(key: string, status: AttendanceStatus) {
    attendance.value = attendance.value.map((a) => (keyOf(a) === key ? { ...a, status, reason: status === 'Expected' || status === 'Attended' ? null : a.reason } : a));
  }

  function setReason(key: string, reason: string) {
    attendance.value = attendance.value.map((a) => (keyOf(a) === key ? { ...a, reason: reason || null } : a));
  }

  function markAll(status: AttendanceStatus) {
    // «Vinieron» respeta a quien avisó de que faltaba (antes o después de la sesión).
    const warned = (a: AttendanceInput) => a.status === 'WillMiss' || (lineOf(keyOf(a))?.warned ?? false);
    attendance.value = attendance.value.map((a) => (injured(a) || (status === 'Attended' && warned(a)) ? a : { ...a, status, reason: status === 'Attended' || status === 'Expected' ? null : a.reason }));
  }

  return { details, items, attendance, lineOf, injured, itemsDirty, savedWithItems, itemsTotal, itemsProblem, attendanceDirty, take, retake, setStatus, setReason, markAll };
}

export type SessionDrafts = ReturnType<typeof useSessionDrafts>;
