import { computed, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import type { GroundDto, MatchCallUpDto, SquadGroundsDto } from '@/types/api';

/**
 * Los campos de la liga, para la cita: solo hacen falta a quien la prepara, así que se piden cuando puede prepararla.
 * A la lista se suman el de la cita guardada y el del partido si no venían en ella.
 */
export function useCallUpGrounds(squadId: () => string, canEdit: Readonly<Ref<boolean>>, data: Ref<MatchCallUpDto | null>) {
  const grounds = ref<SquadGroundsDto | null>(null);
  watch(
    canEdit,
    async (can) => {
      if (!can || grounds.value) return;
      try {
        grounds.value = await api.trainings.grounds(squadId());
      } catch {
        grounds.value = { homeGroundId: null, grounds: [] };
      }
    },
    { immediate: true },
  );
  const groundList = computed<GroundDto[]>(() => {
    const list = grounds.value?.grounds ?? [];
    const extra = [data.value?.meetGround, data.value?.matchGround].filter((g): g is GroundDto => !!g && !list.some((x) => x.id === g.id));
    return [...list, ...extra];
  });
  return { grounds, groundList };
}
