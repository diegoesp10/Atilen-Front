import { computed, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import type { SquadDisciplineDto } from '@/types/api';

/**
 * Quién llega apercibido o sancionado al próximo partido de liga (en la tabla de la temporada, no en las fichas) y las
 * tarjetas del cuerpo técnico. Si no llega, todo sale igual, sin las marcas.
 */
export function useSquadDiscipline(squadId: Ref<string>, revision: Ref<number>) {
  const discipline = ref<SquadDisciplineDto | null>(null);

  async function loadDiscipline(id: string, silent = false) {
    try {
      const fresh = await api.squads.discipline(id, silent);
      if (id === squadId.value) discipline.value = fresh;
    } catch {
      /* sin marcas, o las que había */
    }
  }

  watch(
    squadId,
    (id) => {
      discipline.value = null;
      void loadDiscipline(id);
    },
    { immediate: true },
  );
  // Una baja o una reincorporación cambian quién llega apercibido o sancionado: sin vaciar las marcas mientras llegan.
  watch(revision, () => void loadDiscipline(squadId.value, true));

  const playerDiscipline = computed(() => new Map((discipline.value?.players ?? []).map((p) => [p.squadPlayerId, p.next])));
  const staffDiscipline = computed(() => new Map((discipline.value?.staff ?? []).map((s) => [s.coachId, s.discipline])));
  const playerCycles = computed(() => new Map((discipline.value?.cycles ?? []).map((c) => [c.squadPlayerId, c])));

  return { playerDiscipline, staffDiscipline, playerCycles };
}
