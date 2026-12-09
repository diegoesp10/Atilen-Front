import { computed, ref, watch, type Ref, type ShallowRef } from 'vue';
import { api } from '@/api';
import { useAuthStore } from '@/stores/auth';
import type { MatchSheetDto, SuggestionDto } from '@/types/api';

/** Jugador vinculado a esta plantilla: puede proponer su línea (corregirla o crearla) y ver qué pasó con lo que envió. */
export function useSheetSuggestions(props: Readonly<{ squadId: string; matchId: string }>, data: ShallowRef<MatchSheetDto | null>, canEdit: Ref<boolean>) {
  const auth = useAuthStore();
  const myEntryId = computed(() => (auth.playerSquad?.squadId === props.squadId ? auth.playerSquad.squadPlayerId : null));
  const myPerformance = computed(() => data.value?.entries.find((e) => e.player.id === myEntryId.value)?.performance ?? null);
  const canSuggest = computed(() => myEntryId.value !== null && !canEdit.value && data.value?.match.status === 'Played');
  const mySuggestions = ref<SuggestionDto[]>([]);
  const suggesting = ref(false);
  const sentNotice = ref(false);
  watch(canSuggest, async (can) => {
    if (!can) return;
    try {
      mySuggestions.value = (await api.players.suggestions()).filter((s) => s.match.id === props.matchId);
    } catch { /* sin lista de sugerencias no pasa nada: el botón sigue disponible */ }
  }, { immediate: true });
  const pendingSuggestion = computed(() => mySuggestions.value.find((s) => s.status === 'Pending') ?? null);
  const lastResolved = computed(() => mySuggestions.value.find((s) => s.status !== 'Pending') ?? null);
  function onSuggestionSent(suggestion: SuggestionDto) {
    mySuggestions.value = [suggestion, ...mySuggestions.value];
    suggesting.value = false;
    sentNotice.value = true;
  }

  return { myPerformance, canSuggest, suggesting, sentNotice, pendingSuggestion, lastResolved, onSuggestionSent };
}
