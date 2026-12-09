import { computed, ref, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { useSquadDesks } from '@/components/trainings/squadDesks';
import { useLazyMount } from '@/composables/useLazyMount';
import type { ExerciseDto, MatchDto, PlannedSessionDto, SquadSummaryDto, TrainingSummaryDto } from '@/types/api';
import { queryText, type Loaded } from './agendaView';

interface AgendaWindowsOptions {
  squads: Ref<SquadSummaryDto[]>;
  /** La plantilla a la vista (la elegida o la única). */
  chosen: Ref<SquadSummaryDto | null>;
  desks: ReturnType<typeof useSquadDesks>;
  /** La ventana de entrada ya cargada, para encontrar la plantilla de un entrenamiento de `?sesion=`. */
  base: Ref<Loaded | null>;
  /** Vuelve a pedir lo que se ve tras guardar algo. */
  refresh: () => void;
  /** Quita de lo cargado una sesión propia borrada. */
  dropSession: (id: string) => void;
}

/**
 * Las ventanas de la Agenda: la sesión propia (nueva o la pulsada), qué preparar en un hueco, el entrenamiento nuevo de
 * una plantilla, el entrenamiento abierto (también desde `?sesion=`) y, de la plantilla a la vista, su biblioteca y los
 * de prueba; cada una se monta la primera vez que se abre.
 */
export function useAgendaWindows({ squads, chosen, desks, base, refresh, dropSession }: AgendaWindowsOptions) {
  const route = useRoute();
  const router = useRouter();

  const sessionOpen = ref(false);
  const editing = ref<PlannedSessionDto | null>(null);
  const proposedDate = ref<string | null>(null);
  const proposedTime = ref<string | null>(null);
  const chooserOpen = ref(false);
  const chooserSquadsOnly = ref(false);
  const trainingSquad = ref<SquadSummaryDto | null>(null);
  const trainingOpen = ref(false);
  const squadLibraryError = ref<string | null>(null);
  // El entrenamiento abierto y su plantilla (que se queda al cerrarlo, para que la ventana salga con su animación).
  const selectedTraining = ref<string | null>(null);
  const selectedSquadId = ref<string | null>(null);
  const libraryOpen = ref(false);
  const trialsOpen = ref(false);

  const sessionMounted = useLazyMount(sessionOpen);
  const chooserMounted = useLazyMount(chooserOpen);
  const trainingMounted = useLazyMount(trainingOpen);
  const selectedMounted = useLazyMount(() => selectedTraining.value !== null);
  const libraryMounted = useLazyMount(libraryOpen);
  const trialsMounted = useLazyMount(trialsOpen);

  function openOwn() {
    chooserOpen.value = false;
    editing.value = null;
    sessionOpen.value = true;
  }
  // Un hueco: sin plantillas, directamente la sesión propia; con ellas, se elige qué preparar.
  function planAt(date: string | null, time: string | null = null) {
    proposedDate.value = date;
    proposedTime.value = time;
    if (squads.value.length === 0) return openOwn();
    chooserSquadsOnly.value = false;
    chooserOpen.value = true;
  }
  // «Nuevo entrenamiento»: el de la plantilla a la vista; con todas juntas, se elige para cuál.
  const newTrainingHint = computed(() =>
    chosen.value
      ? `Un entrenamiento de ${chosen.value.teamName}: sus jugadores lo ven en su agenda y reciben la citación, y pasas lista`
      : 'Un entrenamiento de una de tus plantillas: sus jugadores lo ven en su agenda y reciben la citación, y pasas lista',
  );
  function newTraining() {
    proposedDate.value = null;
    proposedTime.value = null;
    if (chosen.value) return void openSquadTraining(chosen.value);
    chooserSquadsOnly.value = true;
    chooserOpen.value = true;
  }
  // El entrenamiento de una plantilla se prepara con la biblioteca de esa plantilla.
  async function openSquadTraining(squad: SquadSummaryDto) {
    chooserOpen.value = false;
    squadLibraryError.value = null;
    const desk = await desks.ensure(squad.id);
    if (!desk.loaded && desk.error) {
      squadLibraryError.value = `No se ha podido cargar la biblioteca de ${squad.teamName}: ${desk.error}. Puedes escribir los ejercicios sueltos.`;
    }
    trainingSquad.value = squad;
    trainingOpen.value = true;
  }

  function openSession(session: PlannedSessionDto) {
    editing.value = session;
    sessionOpen.value = true;
  }
  // El entrenamiento de una plantilla se abre aquí: sus ejercicios, la lista y, si se puede, cambiarlo.
  function openTraining(squadId: string, sessionId: string) {
    selectedSquadId.value = squadId;
    selectedTraining.value = sessionId;
    void desks.ensure(squadId);
  }
  function closeTraining() {
    selectedTraining.value = null;
    if (route.query.sesion) void router.replace({ query: { ...route.query, sesion: undefined } });
  }
  // `?sesion=` (un aviso de la campanita, la tarjeta de la plantilla o la dirección de la antigua pestaña): la plantilla
  // viene en `?plantilla=` o, con una sola, es esa; si no, se busca el entrenamiento en lo ya cargado.
  function squadOfTraining(sessionId: string) {
    const id = chosen.value?.id ?? queryText(route.query.plantilla);
    if (id && squads.value.some((s) => s.id === id)) return id;
    return base.value?.squads.find(({ items }) => items.some((i) => i.training?.id === sessionId))?.squad.id ?? null;
  }
  watch(
    [() => route.query.sesion, base],
    ([sesion]) => {
      const sessionId = queryText(sesion);
      if (!sessionId || selectedTraining.value === sessionId) return;
      const squadId = squadOfTraining(sessionId);
      if (squadId) openTraining(squadId, sessionId);
    },
    { immediate: true },
  );
  // El partido se abre en su página: antes de jugarse, en la convocatoria.
  function openMatch(squad: SquadSummaryDto, match: MatchDto) {
    const played = match.status === 'Played' || new Date(match.kickoffAt).getTime() <= Date.now();
    void router.push({ name: 'sheet', params: { squadId: squad.id, matchId: match.id }, query: played ? {} : { tab: 'convocatoria' } });
  }

  function onSaved() {
    sessionOpen.value = false;
    refresh();
  }
  function onDeleted(id: string) {
    sessionOpen.value = false;
    dropSession(id);
  }
  function onTrainingCreated() {
    trainingOpen.value = false;
    refresh();
  }
  // Le han hecho ficha a uno de prueba: la plantilla tiene un jugador más (fotos, lista) y la lista de prueba cambia.
  async function onPromoted(squadId: string) {
    await Promise.all([desks.reloadDetail(squadId), desks.reloadTrials(squadId)]);
    refresh();
  }
  const calendarSelected = computed(() => selectedTraining.value ?? (sessionOpen.value ? editing.value?.id ?? null : null));
  const onCalendarTraining = (squad: SquadSummaryDto, training: TrainingSummaryDto) => openTraining(squad.id, training.id);
  const onListTraining = (session: TrainingSummaryDto) => openTraining(session.squadId, session.id);
  // Lo que cambia la ventana del entrenamiento abierto o las de la plantilla a la vista, en la plantilla que es.
  function onSelectedTrialsChanged() {
    if (selectedSquadId.value) void desks.reloadTrials(selectedSquadId.value);
  }
  function onSelectedPromoted() {
    if (selectedSquadId.value) void onPromoted(selectedSquadId.value);
  }
  function onLibraryChanged(exercises: ExerciseDto[]) {
    if (chosen.value) desks.setLibrary(chosen.value.id, exercises);
  }
  function onTrialsChanged() {
    if (chosen.value) void desks.reloadTrials(chosen.value.id);
  }
  function onTrialsPromoted() {
    if (chosen.value) void onPromoted(chosen.value.id);
  }

  return {
    sessionOpen,
    editing,
    proposedDate,
    proposedTime,
    chooserOpen,
    chooserSquadsOnly,
    trainingSquad,
    trainingOpen,
    squadLibraryError,
    selectedTraining,
    selectedSquadId,
    libraryOpen,
    trialsOpen,
    sessionMounted,
    chooserMounted,
    trainingMounted,
    selectedMounted,
    libraryMounted,
    trialsMounted,
    openOwn,
    planAt,
    newTrainingHint,
    newTraining,
    openSquadTraining,
    openSession,
    closeTraining,
    openMatch,
    onSaved,
    onDeleted,
    onTrainingCreated,
    calendarSelected,
    onCalendarTraining,
    onListTraining,
    onSelectedTrialsChanged,
    onSelectedPromoted,
    onLibraryChanged,
    onTrialsChanged,
    onTrialsPromoted,
  };
}
