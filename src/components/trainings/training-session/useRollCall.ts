import { computed, type Ref } from 'vue';
import { groupByPosition, useGroupByPosition, type PositionGroup } from '@/composables/usePositionGrouping';
import type { AttendanceInput, Position, TrainingSessionDto } from '@/types/api';
import { keyOf } from './trainingSession';

/**
 * Quién viene, agrupable por posición como todas las listas; los que vienen a prueba (sin ficha) van aparte, al final.
 * Quien causó baja después de la sesión sigue en su lista (es historial), en el grupo «De baja».
 */
export function useRollCall(opts: {
  session: Ref<TrainingSessionDto | null>;
  attendance: Ref<AttendanceInput[]>;
  positions: () => Record<string, Position | null> | undefined;
}) {
  const { session, attendance, positions } = opts;
  const groupedRollCall = useGroupByPosition('training-roll-call');
  const leftLine = (a: AttendanceInput) => session.value?.attendance.find((l) => keyOf(l) === keyOf(a))?.left ?? false;
  const rollCallGroups = computed<PositionGroup<AttendanceInput>[]>(() => {
    if (!groupedRollCall.value) return groupByPosition(attendance.value, () => null, false, undefined, leftLine);
    const squad = attendance.value.filter((a) => a.squadPlayerId !== null);
    const trials = attendance.value.filter((a) => a.squadPlayerId === null);
    const groups = groupByPosition(squad, (a) => positions()?.[a.squadPlayerId ?? ''] ?? null, true, undefined, leftLine);
    return trials.length > 0 ? [...groups, { key: 'trial', label: 'A prueba', position: null, rows: trials }] : groups;
  });
  return { groupedRollCall, rollCallGroups };
}
