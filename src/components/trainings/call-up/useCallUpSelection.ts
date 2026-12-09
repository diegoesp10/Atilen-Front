import { computed, type Ref } from 'vue';
import type { CallUpEntryDto, MatchCallUpDto } from '@/types/api';
import { blocked, selectable } from './callUp';

/**
 * Marcar y desmarcar convocados en el borrador, de uno en uno, por grupo o todos, sin pasarse del número: quien no puede
 * ir (lesionado o sancionado) no se marca y, con la convocatoria llena, hay que quitar a alguno para meter a otro.
 */
export function useCallUpSelection(opts: {
  data: Ref<MatchCallUpDto | null>;
  called: Ref<Set<string>>;
  size: Ref<number | null>;
  full: Readonly<Ref<boolean>>;
  sorted: Readonly<Ref<CallUpEntryDto[]>>;
}) {
  const { data, called, size, full, sorted } = opts;
  const blockedIds = computed(() => new Set((data.value?.entries ?? []).filter(blocked).map((e) => e.squadPlayerId)));

  function toggle(id: string) {
    if (blockedIds.value.has(id)) return;
    const next = new Set(called.value);
    if (next.has(id)) next.delete(id);
    else if (!full.value) next.add(id);
    called.value = next;
  }

  // «Todos» solo si caben todos en el número.
  const allBlocked = computed(() => {
    const available = sorted.value.filter(selectable).length;
    return size.value !== null && available > size.value ? `No caben todos: la convocatoria es de ${size.value}` : undefined;
  });
  function groupBlocked(entries: CallUpEntryDto[]) {
    const adding = entries.filter((e) => selectable(e) && !called.value.has(e.squadPlayerId)).length;
    if (adding === 0 || size.value === null || called.value.size + adding <= size.value) return undefined;
    return `No caben: la convocatoria es de ${size.value} y llevas ${called.value.size}`;
  }

  function selectAll(on: boolean) {
    called.value = on ? new Set(sorted.value.filter(selectable).map((e) => e.squadPlayerId)) : new Set();
  }

  function selectGroup(entries: CallUpEntryDto[]) {
    const available = entries.filter(selectable);
    const on = available.some((e) => !called.value.has(e.squadPlayerId));
    if (on && groupBlocked(entries)) return;
    const next = new Set(called.value);
    for (const e of available) {
      if (on) next.add(e.squadPlayerId);
      else next.delete(e.squadPlayerId);
    }
    called.value = next;
  }

  return { toggle, allBlocked, groupBlocked, selectAll, selectGroup };
}
