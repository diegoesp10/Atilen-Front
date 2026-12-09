import { computed, onBeforeUnmount, reactive, ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import type { MatchVideoAnalysisDto } from '@/types/api';
import { PAGE, proposedAssignments, teamFixed, waitingStates } from './videoProposal';

/**
 * El análisis del vídeo del partido para «Del vídeo»: lo pide al montarse, lo sigue mientras se analiza y guarda lo que
 * el técnico va eligiendo en cada vídeo (su equipo, la ficha de cada jugador y cuántos se enseñan).
 */
export function useVideoAnalysis(props: Readonly<{ squadId: string; matchId: string }>) {
  const analysis = ref<MatchVideoAnalysisDto | null>(null);
  const loading = ref(true);
  const loadError = ref<string | null>(null);
  /** Plegado cuando la propuesta ya se volcó (o no hay vídeo): el acta queda a la vista; se abre con un clic. */
  const open = ref(true);

  /** Lo que el técnico va eligiendo, por vídeo: cuál de los dos equipos es el suyo y a qué ficha va cada jugador seguido. */
  const ourTeam = reactive<Record<string, number | null>>({});
  const assigned = reactive<Record<string, Record<number, string | null>>>({});
  const shown = reactive<Record<string, number>>({});

  function adopt(next: MatchVideoAnalysisDto, reset = false) {
    for (const part of next.videos) {
      const previous = analysis.value?.videos.find((v) => v.videoId === part.videoId);
      // Una pasada nueva del analizador numera a los jugadores de otra forma: lo elegido antes ya no vale.
      const fresh = reset || !previous || previous.finishedAt !== part.finishedAt;
      if (fresh || !(part.videoId in ourTeam)) {
        ourTeam[part.videoId] = teamFixed(part) ? part.suggestedOurTeam : (part.ourTeam ?? part.suggestedOurTeam);
        assigned[part.videoId] = proposedAssignments(part, ourTeam[part.videoId]);
        shown[part.videoId] = part.identified ? part.players.length : PAGE;
      }
    }
    analysis.value = next;
  }

  const parts = computed(() => analysis.value?.videos ?? []);
  const readyParts = computed(() => parts.value.filter((p) => p.state === 'Ready'));
  const chosenParts = computed(() => readyParts.value.filter((p) => ourTeam[p.videoId] === 0 || ourTeam[p.videoId] === 1));

  const busyWithAnalysis = computed(() => analysis.value?.videos.some((v) => waitingStates.includes(v.state) || v.state === 'Paused') ?? false);
  /** Se está analizando (o el analizador espera en pausa): se pregunta a menudo para ver el avance casi en directo. */
  const analysingNow = computed(() => analysis.value?.videos.some((v) => v.state === 'Running' || (v.state === 'Paused' && v.pausedMidway)) ?? false);
  /** Hay algo esperando a un analizador y no hay ninguno encendido (ningún latido en los últimos 2 minutos): no avanzaría. */
  const noAnalyzer = computed(() =>
    !!analysis.value?.enabled && !analysis.value.analyzerOnline && analysis.value.videos.some((v) => waitingStates.includes(v.state)));

  // Mientras se analiza se pregunta la huella cada 2 s (lo que esté en cola o comprimiéndose, cada 5 s) y el análisis entero
  // solo si ha cambiado; con la pestaña oculta se para y, al volver, se pregunta enseguida. Tras salir del acta no se
  // programa nada más, aunque quede una respuesta en camino.
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = !disposed && !document.hidden && busyWithAnalysis.value ? setTimeout(() => void check(), analysingNow.value ? 2_000 : 5_000) : null;
  }
  async function check() {
    try {
      const { stamp } = await api.squads.videoAnalysisStamp(props.squadId, props.matchId);
      if (stamp !== analysis.value?.stamp) return await load(true);
    } catch {
      // Sin conexión o la API ocupada: se vuelve a preguntar en la siguiente.
    }
    schedule();
  }
  function onVisibility() {
    if (!document.hidden && !disposed && busyWithAnalysis.value) void check();
    else schedule();
  }
  document.addEventListener('visibilitychange', onVisibility);

  async function load(silent = false) {
    try {
      const first = analysis.value === null;
      adopt(await api.squads.videoAnalysis(props.squadId, props.matchId, silent));
      if (first) open.value = parts.value.some((p) => p.state !== 'Ready' || !p.appliedAt);
      loadError.value = null;
    } catch (e) {
      if (!silent) loadError.value = errorMessage(e);
    } finally {
      loading.value = false;
      schedule();
    }
  }
  void load();
  onBeforeUnmount(() => {
    disposed = true;
    if (timer) clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  });

  return { analysis, loading, loadError, open, ourTeam, assigned, shown, adopt, parts, readyParts, chosenParts, noAnalyzer, schedule, load };
}
