import { ref, shallowRef, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import type { InjuryFormMode, InjuryFormPlayer, InjuryFormPreset } from '@/components/squads/injury-form/injuryForm';
import type { InjuryDto, TrainingSessionDto } from '@/types/api';
import { injuryCandidatesOf, sessionOccasion } from './trainingSession';

/**
 * Las lesiones de esta sesión: el cuerpo técnico apunta quién se lesionó aquí (ya empezada) o corrige esa lesión. La
 * sesión queda como el sitio donde se lesionó; en ella entrenó hasta entonces (se le pasa lista como a los demás) y
 * desde ahí sale de baja. Prepara el formulario de la lesión con lo que toca en cada caso.
 */
export function useSessionInjuries(opts: {
  squadId: () => string;
  session: Ref<TrainingSessionDto | null>;
  photos: () => Record<string, string | null>;
  error: Ref<string | null>;
}) {
  const { squadId, session, photos, error } = opts;
  const injuryFormOpen = ref(false);
  const injuryForm = shallowRef<{ mode: InjuryFormMode; target: InjuryDto | null; preset: InjuryFormPreset | null; players: InjuryFormPlayer[]; injured: string[] }>({
    mode: 'new',
    target: null,
    preset: null,
    players: [],
    injured: [],
  });
  const injuryLoading = ref(false);

  // Las lesiones de la plantilla: quién tiene ya una abierta (no puede tener dos) y la lesión entera para corregirla.
  async function squadInjuries() {
    injuryLoading.value = true;
    error.value = null;
    try {
      return await api.squads.injuries(squadId());
    } catch (e) {
      error.value = errorMessage(e);
      return null;
    } finally {
      injuryLoading.value = false;
    }
  }

  async function openInjuryNew() {
    const s = session.value;
    if (!s) return;
    const list = await squadInjuries();
    if (!list) return;
    const players = injuryCandidatesOf(s, photos());
    const open = list.filter((i) => i.active && !i.playerLeft).map((i) => i.squadPlayerId);
    injuryForm.value = { mode: 'new', target: null, preset: { occasion: sessionOccasion(s), lockOccasion: true }, players, injured: open };
    injuryFormOpen.value = true;
  }

  // Corregir la que se hizo aquí o, con here, enlazar a esta sesión una lesión con el parte de este día.
  async function openInjuryEdit(injuryId: string, here = false) {
    const s = session.value;
    if (!s) return;
    const list = await squadInjuries();
    if (!list) return;
    const injury = list.find((i) => i.id === injuryId);
    if (!injury || injury.playerLeft || injury.continuedOn) {
      error.value = 'Esa lesión ya no se puede corregir desde aquí: es historial de la plantilla.';
      return;
    }
    injuryForm.value = {
      mode: 'edit',
      target: injury,
      preset: here ? { occasion: sessionOccasion(s), lockOccasion: true } : null,
      players: [{ id: injury.squadPlayerId, fullName: injury.playerName, photoUrl: photos()[injury.squadPlayerId] ?? null }],
      injured: [],
    };
    injuryFormOpen.value = true;
  }

  return { injuryFormOpen, injuryForm, injuryLoading, openInjuryNew, openInjuryEdit };
}
