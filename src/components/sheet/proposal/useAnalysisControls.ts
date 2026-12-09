import { ref, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import type { MatchVideoAnalysisDto, VideoAnalysisPartDto } from '@/types/api';
import { duration, type AppliedSummary } from './videoProposal';

/**
 * Pedir, cancelar, pausar y reanudar el análisis de cada vídeo. Cada respuesta trae el análisis entero, que se adopta, y
 * vuelve a programar el seguimiento; pedirlo de nuevo olvida el último volcado (`applied`).
 */
export function useAnalysisControls(
  props: Readonly<{ squadId: string; matchId: string }>,
  video: { adopt: (next: MatchVideoAnalysisDto, reset?: boolean) => void; schedule: () => void; load: (silent?: boolean) => Promise<void> },
  applied: Ref<AppliedSummary | null>,
) {
  const { adopt, schedule, load } = video;

  const requesting = ref<string | null>(null);
  const requestError = ref<string | null>(null);
  async function request(part: VideoAnalysisPartDto) {
    const again = part.state === 'Ready';
    if (!(await confirmDialog({
      title: again ? 'Volver a analizar el vídeo' : 'Analizar el vídeo',
      message: `El análisis tarda ${duration(part)} y se hace en segundo plano: puedes cerrar esta página y volver luego. `
        + (again ? 'Se olvida la propuesta actual y lo que hubieras asignado; el acta no se toca.' : 'Lo que salga es una propuesta: nada se escribe en el acta hasta que lo vuelques.'),
      confirmLabel: again ? 'Volver a analizar' : 'Analizar',
    }))) return;

    requesting.value = part.videoId;
    requestError.value = null;
    applied.value = null;
    try {
      adopt(await api.squads.requestVideoAnalysis(props.squadId, props.matchId, part.videoId), true);
      schedule();
    } catch (e) {
      requestError.value = errorMessage(e);
    } finally {
      requesting.value = null;
    }
  }

  const cancelling = ref<string | null>(null);
  async function cancel(part: VideoAnalysisPartDto) {
    if (!(await confirmDialog({
      title: 'Cancelar el análisis',
      message: part.state === 'Running' || part.pausedMidway
        ? 'Se para el analizador (en unos segundos) y se pierde lo analizado hasta ahora. Si solo quieres liberar el equipo un rato, mejor «Pausar»: no se pierde nada. El vídeo y el acta no se tocan; puedes volver a pedirlo luego.'
        : 'El vídeo sale de la cola de análisis. Puedes volver a pedirlo cuando quieras.',
      confirmLabel: 'Cancelar el análisis',
      cancelLabel: 'Seguir',
      danger: true,
    }))) return;

    cancelling.value = part.videoId;
    requestError.value = null;
    try {
      adopt(await api.squads.cancelVideoAnalysis(props.squadId, props.matchId, part.videoId));
      schedule();
    } catch (e) {
      requestError.value = errorMessage(e);
    } finally {
      cancelling.value = null;
    }
  }

  // Pausar no pierde nada: lo que está en cola no empieza y lo que se analiza espera donde va hasta reanudarlo.
  const pausing = ref<string | null>(null);
  async function togglePause(part: VideoAnalysisPartDto) {
    const resume = part.state === 'Paused';
    pausing.value = part.videoId;
    requestError.value = null;
    try {
      adopt(resume
        ? await api.squads.resumeVideoAnalysis(props.squadId, props.matchId, part.videoId)
        : await api.squads.pauseVideoAnalysis(props.squadId, props.matchId, part.videoId));
    } catch (e) {
      requestError.value = errorMessage(e);
      // Puede que mientras tanto haya terminado o lo haya tocado otro: se enseña cómo está.
      void load(true);
    } finally {
      pausing.value = null;
      schedule();
    }
  }

  return { requesting, requestError, request, cancelling, cancel, pausing, togglePause };
}
