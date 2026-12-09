import { computed, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import type { TabItem } from '@/components/ui/tabs';
import type { MatchRescheduleViewDto } from '@/types/reschedules';

/**
 * El cambio de horario del partido, para quien lo ve (`seesReschedule`: el club y el cuerpo técnico, antes del partido). Se pide ya,
 * sin esperar a la pestaña, para avisar en toda la página si le toca contestar a este equipo.
 */
export function useMatchReschedule(props: Readonly<{ matchId: string }>, seesReschedule: Ref<boolean>) {
  const rescheduleView = ref<MatchRescheduleViewDto | null>(null);
  watch(seesReschedule, (sees) => {
    if (sees && !rescheduleView.value) api.reschedules.get(props.matchId, true).then((v) => { rescheduleView.value ??= v; }).catch(() => undefined);
  }, { immediate: true });
  const rescheduleAwaiting = computed(() => (rescheduleView.value?.active?.awaitingMe ? rescheduleView.value.active : null));
  /** La pestaña dice cómo va el cambio: por contestar, pendiente de presentar en la federación o en marcha. */
  function rescheduleTab(item: TabItem): TabItem {
    const active = rescheduleView.value?.active;
    if (!active) return item;
    if (active.awaitingMe) return { ...item, icon: 'triangle-exclamation', title: 'Tienes una propuesta de cambio de horario por contestar' };
    if (active.status === 'Agreed' && !active.federationSentAt && rescheduleView.value?.myTeamId) return { ...item, icon: 'paper-plane', title: 'Hay un acuerdo de horario pendiente de presentar en la federación' };
    return { ...item, icon: 'clock-rotate-left', title: 'Hay un cambio de horario en marcha' };
  }

  return { rescheduleView, rescheduleAwaiting, rescheduleTab };
}
