import { computed, ref, watch, type Ref } from 'vue';
import { api } from '@/api';
import { useAsync } from '@/composables/useAsync';
import type { MatchSheetAccessDto, MatchSquadSheetDto } from '@/types/api';

/** El acta del rival vista desde fuera, con lo que dan sus pases y cómo pedirlos. */
export type RivalSheet = MatchSquadSheetDto & { access: MatchSheetAccessDto };
/** Qué decir de lo interno del rival: con pase, aprobado, pendiente o que se puede pedir. */
export type RivalAccessState = 'pass' | 'ready' | 'pending' | 'requestable';

/**
 * Lo interno del rival en este partido (acta interna y vídeo): se ve con un pase de su club, que se le puede pedir si
 * su plantilla está abierta a solicitudes. Se consulta como visitante, igual que desde la página del partido, y solo
 * cuando el partido ya se ha jugado y quien mira da pases (el club y su cuerpo técnico).
 */
export function useRivalAccess(props: Readonly<{ squadId: string; matchId: string }>, matchOver: Ref<boolean>, canGivePasses: Ref<boolean>) {
  const visitor = useAsync(() => api.matches.get(props.matchId), { immediate: false, redirectOnError: false, revalidate: true });
  watch(
    () => [matchOver.value, canGivePasses.value] as const,
    ([over, staff]) => { if (over && staff && !visitor.data.value && !visitor.loading.value) void visitor.run(); },
    { immediate: true },
  );
  const rival = computed(() => visitor.data.value?.sheets.find((s): s is RivalSheet => s.squadId !== props.squadId && !s.insider && !!s.access) ?? null);
  const rivalRequestable = computed(() => (rival.value?.access?.canRequest && !rival.value.access.videoPass ? [rival.value.squadId] : []));
  const requestingRival = ref(false);
  const requestPreferVideo = ref(false);
  const rivalRequested = ref(false);
  // Qué decir de lo interno del rival bajo el marcador: con pase, aprobado, pendiente o que se puede pedir; si no, nada (ni la
  // tarjeta).
  const rivalAccessState = computed<RivalAccessState | null>(() => {
    const access = rival.value?.access;
    if (!matchOver.value || !access) return null;
    if (access.sheetPass || access.videoPass) return 'pass';
    if (access.readyPassCode) return 'ready';
    if (access.requestStatus === 'Pending' || rivalRequested.value) return 'pending';
    return access.canRequest ? 'requestable' : null;
  });
  function requestRival(video: boolean) {
    requestPreferVideo.value = video;
    requestingRival.value = true;
  }
  async function onRivalRequested() {
    requestingRival.value = false;
    rivalRequested.value = true;
    await visitor.run();
  }

  return { rival, rivalRequestable, requestingRival, requestPreferVideo, rivalAccessState, requestRival, onRivalRequested };
}
