import { computed, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { useMyClub } from '@/composables/useMyClub';
import { useSeasonStore } from '@/stores/season';
import type { CompetitionDto } from '@/types/api';
import { competitionOptions, firstChoice } from '@/utils/territories';

const STORAGE_KEY = 'tt.home-competition';

// Compartida por los bloques de la portada (jornada, previsor, árbitros): cambiar la liga en uno la cambia en todos.
const competitions = shallowRef<CompetitionDto[]>([]);
const selectedId = ref<string | null>(null);
const ready = ref(false);
let request: Promise<void> | null = null;
// Las ligas son de una temporada (X-Season): al cambiarla se vuelven a pedir.
let requestSeason: string | null | undefined;

/**
 * La liga que enseña la portada. Al abrir, la de tu club (si el ajuste está activo); si no, la última que se vio en
 * este dispositivo; si no, la primera de la lista (la primera nacional), como en Liga y Equipos.
 */
export function useHomeCompetition() {
  const { preferredCompetition, withMyClubFirst } = useMyClub();
  const season = useSeasonStore();

  if (!request || requestSeason !== season.selectedId) {
    const forSeason = season.selectedId;
    requestSeason = forSeason;
    ready.value = false;
    request = api.competitions
      .list()
      .then((list) => {
        if (requestSeason !== forSeason) return;
        competitions.value = list;
        let saved: string | null = null;
        try {
          saved = localStorage.getItem(STORAGE_KEY);
        } catch { /* sin almacenamiento local: se empieza por la primera */ }
        const shown = competitionOptions(list);
        selectedId.value = preferredCompetition(list)
          ?? shown.find((o) => o.value === saved)?.value
          ?? firstChoice(shown);
      })
      .catch(() => {
        if (requestSeason === forSeason) request = null;
      })
      .finally(() => {
        if (requestSeason === forSeason) ready.value = true;
      });
  }

  // Para elegir primero el ámbito y luego la liga (TerritoryLeagueSelect), con las de tu club arriba.
  const options = computed(() => withMyClubFirst(competitionOptions(competitions.value)));

  function select(id: string | null) {
    selectedId.value = id;
    if (!id) return;
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch { /* sin almacenamiento local: se vuelve a la primera la próxima vez */ }
  }

  return { competitions, options, selectedId, ready, select };
}
