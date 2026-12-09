import { computed, ref, shallowRef, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { centsToEuros, eurosToCents } from '@/components/passes/passes';
import { useSort } from '@/composables/useSort';
import type { ClubPassPricesDto, MatchPassPriceDto } from '@/types/api';
import { draftInvalid, draftOf, optionalCents, rowKey, type PriceDraft } from './clubPasses';

interface PassPricesOptions {
  /** El aviso de error de la página. */
  error: Ref<string | null>;
  /** Lo que se está guardando ('defaults' o la clave de la fila). */
  busy: Ref<string | null>;
  /** Sin la cuenta de cobro activa, el porqué de que los pases solo puedan ser gratis. */
  freeOnly: Ref<string | null>;
}

/**
 * Los precios de los pases: los generales del club y los de cada partido jugado, con lo que se está escribiendo en cada
 * casilla (`defaults`, `rowDrafts`), el filtro de partidos con contenido, su orden y guardarlos.
 */
export function usePassPrices({ error, busy, freeOnly }: PassPricesOptions) {
  const prices = shallowRef<ClubPassPricesDto | null>(null);
  const defaults = ref<PriceDraft>({ sheet: '0', video: '0' });
  const onlyWithContent = ref(true);
  const rowDrafts = ref<Record<string, PriceDraft>>({});
  // La fila guardada hace un momento ('defaults' o su clave), con su «Guardado».
  const saved = ref<string | null>(null);

  function fillPrices(data: ClubPassPricesDto) {
    prices.value = data;
    defaults.value.sheet = centsToEuros(data.sheetPriceCents);
    defaults.value.video = centsToEuros(data.videoPriceCents);
    for (const m of data.matches) rowDrafts.value[rowKey(m)] = draftOf(m);
  }

  const matchRows = computed(() => (prices.value?.matches ?? []).filter((m) => !onlyWithContent.value || m.hasSheet || m.hasVideo));
  // Los precios se escriben en la tabla: solo se ordena por el partido, y la fila conserva su clave al moverse.
  const { sorted: sortedMatchRows, sortBy: sortMatchRows, state: matchRowSortState } = useSort<MatchPassPriceDto, 'match'>(
    matchRows,
    { match: (m) => Date.parse(m.match.kickoffAt) },
    'match',
  );

  async function saveDefaults() {
    const sheet = eurosToCents(defaults.value.sheet);
    const video = eurosToCents(defaults.value.video);
    if (sheet === null || video === null) return;
    busy.value = 'defaults';
    error.value = null;
    try {
      fillPrices(await api.passes.setPrices(sheet, video));
      saved.value = 'defaults';
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  async function saveRow(m: MatchPassPriceDto) {
    const d = rowDrafts.value[rowKey(m)];
    if (!d || draftInvalid(d, freeOnly.value)) return;
    busy.value = rowKey(m);
    error.value = null;
    try {
      // Solo se sustituye la fila guardada: lo que se esté escribiendo en otras filas no se pierde.
      const updated = await api.passes.setMatchPrice(m.squadId, m.matchId, optionalCents(d.sheet), optionalCents(d.video));
      if (prices.value) prices.value = { ...prices.value, matches: prices.value.matches.map((x) => (rowKey(x) === rowKey(m) ? updated : x)) };
      rowDrafts.value[rowKey(updated)] = draftOf(updated);
      saved.value = rowKey(m);
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  return { prices, defaults, onlyWithContent, rowDrafts, saved, fillPrices, sortedMatchRows, sortMatchRows, matchRowSortState, saveDefaults, saveRow };
}
