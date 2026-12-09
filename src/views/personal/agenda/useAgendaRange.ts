import { computed, ref, shallowRef, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { type AgendaEntry, mergeAgenda } from '@/components/personal/agenda';
import type { SquadSummaryDto } from '@/types/api';
import { baseRangeOf, contains, inDays, upcomingRangeOf, type DayRange, type Loaded } from './agendaView';

/**
 * Lo de los días que se ven. Al entrar se pide de una vez una ventana con el mes del calendario de hoy y «Lo próximo»;
 * mientras el calendario se mueva dentro de ella, se filtra lo que ya hay y, fuera, se pide el tramo que enseña. Así, con
 * varias plantillas, moverse por el mes no hace una petición por plantilla cada vez.
 */
export function useAgendaRange(squads: Ref<SquadSummaryDto[]>, showsSquad: (squad: SquadSummaryDto) => boolean) {
  const upcomingRange = upcomingRangeOf();
  const baseWindow = baseRangeOf(upcomingRange);

  async function fetchRange(range: DayRange): Promise<Loaded> {
    const list = squads.value;
    const [own, ...perSquad] = await Promise.allSettled([
      api.personal.planned(range.from, range.to),
      ...list.map((squad) => api.trainings.agenda(squad.id, range.from, range.to)),
    ]);
    const errors: string[] = [];
    if (own.status === 'rejected') errors.push(`Tus sesiones: ${errorMessage(own.reason)}`);
    const bySquad = list.map((squad, i) => {
      const result = perSquad[i]!;
      if (result.status === 'rejected') errors.push(`${squad.teamName}: ${errorMessage(result.reason)}`);
      return { squad, items: result.status === 'fulfilled' ? result.value : [] };
    });
    return { range, sessions: own.status === 'fulfilled' ? own.value : [], squads: bySquad, errors };
  }

  // Dos tramos: la ventana de entrada (base) y el último que se ha visto fuera de ella (outside). Cada uno lleva su
  // contador: una respuesta vieja de uno no pisa la nueva, y pedir fuera no descarta la ventana que aún está llegando.
  const base = shallowRef<Loaded | null>(null);
  const outside = shallowRef<Loaded | null>(null);
  const range = ref<DayRange | null>(null);
  const pending = ref({ base: 0, outside: 0 });
  const calls = { base: 0, outside: 0 };

  async function fetchInto(target: 'base' | 'outside', window: DayRange) {
    const call = ++calls[target];
    pending.value = { ...pending.value, [target]: pending.value[target] + 1 };
    try {
      const loaded = await fetchRange(window);
      if (call !== calls[target]) return;
      if (target === 'base') base.value = loaded;
      else outside.value = loaded;
    } finally {
      pending.value = { ...pending.value, [target]: pending.value[target] - 1 };
    }
  }
  void fetchInto('base', baseWindow);

  function onRange(next: DayRange) {
    if (range.value?.from === next.from && range.value?.to === next.to) return;
    range.value = next;
    if (contains(baseWindow, next)) return;
    if (outside.value && contains(outside.value.range, next)) return;
    void fetchInto('outside', next);
  }

  // Tras guardar algo, que puede ser de otro día que el que se ve (una sesión movida a la semana que viene): se vuelve a
  // pedir la ventana de entrada y, si se está fuera de ella, el tramo que se ve; si no, el de fuera se olvida y se volverá a
  // pedir al ir allí.
  function refresh() {
    void fetchInto('base', baseWindow);
    const current = range.value;
    if (current && !contains(baseWindow, current)) return void fetchInto('outside', current);
    calls.outside++;
    outside.value = null;
  }

  /** Una sesión propia borrada sale ya de lo cargado, sin volver a pedirlo. */
  function dropSession(id: string) {
    const drop = (loaded: Loaded | null) => (loaded ? { ...loaded, sessions: loaded.sessions.filter((s) => s.id !== id) } : loaded);
    base.value = drop(base.value);
    outside.value = drop(outside.value);
  }

  const shown = computed<Loaded | null>(() => {
    if (!range.value) return null;
    if (contains(baseWindow, range.value)) return base.value;
    if (outside.value && contains(outside.value.range, range.value)) return outside.value;
    return null;
  });
  const refreshing = computed(() => {
    if (!range.value) return false;
    return contains(baseWindow, range.value) ? pending.value.base > 0 : pending.value.outside > 0;
  });
  const entries = computed<AgendaEntry[]>(() => {
    const loaded = shown.value;
    const current = range.value;
    if (!loaded || !current) return [];
    return mergeAgenda(
      loaded.sessions.filter((s) => inDays(current, s.startsAt)),
      loaded.squads.filter(({ squad }) => showsSquad(squad)).map(({ squad, items }) => ({ squad, items: items.filter((i) => inDays(current, i.startsAt)) })),
    );
  });
  const loadErrors = computed(() => shown.value?.errors ?? []);

  return { upcomingRange, base, pending, onRange, refresh, dropSession, refreshing, entries, loadErrors };
}
