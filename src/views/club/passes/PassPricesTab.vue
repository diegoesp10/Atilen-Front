<script setup lang="ts">
import { computed } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { centsToEuros, eurosToCents, fixture } from '@/components/passes/passes';
import type { ClubPassPricesDto, MatchPassPriceDto } from '@/types/api';
import { formatKickoff, passPrice } from '@/utils/format';
import { charged as chargedWith, draftBlocked, draftChanged, draftInvalid, rowKey, type PriceDraft } from './clubPasses';

/**
 * «Precios»: los generales del club y los de cada partido jugado (las filas, ya filtradas y ordenadas). Lo que se escribe
 * en cada casilla, el filtro y el orden los guarda la página (usePassPrices), que es la que guarda.
 */
const props = defineProps<{
  prices: ClubPassPricesDto;
  matchRows: MatchPassPriceDto[];
  sortState: (key: 'match') => { active: boolean; desc: boolean };
  freeOnly: string | null;
  busy: string | null;
  saved: string | null;
}>();
const emit = defineEmits<{ sort: [key: 'match']; saveDefaults: []; saveRow: [m: MatchPassPriceDto] }>();
const defaults = defineModel<PriceDraft>('defaults', { required: true });
const rowDrafts = defineModel<Record<string, PriceDraft>>('rowDrafts', { required: true });
const onlyWithContent = defineModel<boolean>('onlyWithContent', { required: true });

const charged = (text: string) => chargedWith(text, props.freeOnly);
const rowBlocked = (m: MatchPassPriceDto) => draftBlocked(rowDrafts.value[rowKey(m)], props.freeOnly);
const rowInvalid = (m: MatchPassPriceDto) => draftInvalid(rowDrafts.value[rowKey(m)], props.freeOnly);
const rowChanged = (m: MatchPassPriceDto) => draftChanged(rowDrafts.value[rowKey(m)], m);

const defaultsBlocked = computed(() => charged(defaults.value.sheet) || charged(defaults.value.video));
const defaultsInvalid = computed(() => eurosToCents(defaults.value.sheet) === null || eurosToCents(defaults.value.video) === null || defaultsBlocked.value);
</script>

<template>
  <Alert v-if="freeOnly" kind="warning" class="mb-4">{{ freeOnly }}</Alert>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Precios por defecto</h2>
    <p class="mt-1 text-xs text-slate-500">
      Lo que cuesta el acceso a un partido si no le pones uno propio. 0 = gratis. De cada venta, el club se queda el
      {{ prices.clubSharePercent }} % y la plataforma el {{ 100 - prices.clubSharePercent }} % por la gestión.
    </p>
    <form class="mt-3 flex flex-wrap items-end gap-3" @submit.prevent="emit('saveDefaults')">
      <div class="w-36">
        <label class="label" for="default-sheet">Acta interna (€)</label>
        <input id="default-sheet" v-model="defaults.sheet" type="text" inputmode="decimal" class="input tabular-nums" :class="charged(defaults.sheet) ? 'border-danger' : ''" />
      </div>
      <div class="w-36">
        <label class="label" for="default-video">Vídeo (€)</label>
        <input id="default-video" v-model="defaults.video" type="text" inputmode="decimal" class="input tabular-nums" :class="charged(defaults.video) ? 'border-danger' : ''" />
      </div>
      <button type="submit" class="btn-primary" v-busy="busy === 'defaults'" :disabled="busy === 'defaults' || defaultsInvalid">Guardar</button>
      <span v-if="saved === 'defaults'" class="text-xs text-success"><Icon icon="check" class="mr-1 h-3 w-3" />Guardado</span>
    </form>
    <p v-if="defaultsBlocked" class="mt-2 text-xs text-danger">Sin la cuenta de cobro activa, el precio tiene que ser 0 (gratis).</p>
  </section>

  <section class="card mt-6">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-semibold text-slate-900">Precio de cada partido</h2>
      <label class="flex items-center gap-2 text-xs text-slate-600">
        <input v-model="onlyWithContent" type="checkbox" class="h-4 w-4 accent-brand-500" />Solo partidos con acta interna o vídeo
      </label>
    </div>
    <p class="mt-1 text-xs text-slate-500">Deja un precio vacío para usar el general.</p>
    <p v-if="matchRows.length === 0" class="mt-3 text-sm text-slate-500">No hay partidos jugados que mostrar.</p>
    <div v-else class="mt-3 overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="py-2 pr-3 text-left" label="Partido" title="Fecha del partido" v-bind="sortState('match')" @sort="emit('sort', 'match')" />
            <th class="px-2 py-2 text-left">Acta interna (€)</th>
            <th class="px-2 py-2 text-left">Vídeo (€)</th>
            <th class="py-2 pl-2" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="m in matchRows" :key="rowKey(m)">
            <td class="py-2 pr-3">
              <p class="text-slate-900">{{ fixture(m.match) }}</p>
              <p class="text-xs text-slate-500">
                {{ m.teamName }} · {{ formatKickoff(m.match.kickoffAt) }}
                <Badge v-if="!m.openToRequests" tone="slate" class="ml-1">Privada</Badge>
              </p>
            </td>
            <td class="px-2 py-2">
              <input v-model="rowDrafts[rowKey(m)].sheet" type="text" inputmode="decimal" class="input w-24 tabular-nums" :class="charged(rowDrafts[rowKey(m)].sheet) ? 'border-danger' : ''" :placeholder="centsToEuros(prices.sheetPriceCents)" :disabled="!m.hasSheet" :title="m.hasSheet ? undefined : 'Sin acta interna registrada'" />
            </td>
            <td class="px-2 py-2">
              <input v-model="rowDrafts[rowKey(m)].video" type="text" inputmode="decimal" class="input w-24 tabular-nums" :class="charged(rowDrafts[rowKey(m)].video) ? 'border-danger' : ''" :placeholder="centsToEuros(prices.videoPriceCents)" :disabled="!m.hasVideo" :title="m.hasVideo ? undefined : 'Sin vídeo subido'" />
            </td>
            <td class="py-2 pl-2 text-right whitespace-nowrap">
              <button v-if="rowChanged(m)" type="button" class="btn-secondary btn-sm" v-busy="busy === rowKey(m)" :disabled="busy === rowKey(m) || rowInvalid(m)" :title="rowBlocked(m) ? 'Sin la cuenta de cobro activa, el precio tiene que ser 0 (gratis)' : undefined" @click="emit('saveRow', m)">Guardar</button>
              <span v-else-if="saved === rowKey(m)" class="text-xs text-success"><Icon icon="check" class="mr-1 h-3 w-3" />Guardado</span>
              <span v-else-if="freeOnly" class="text-xs text-slate-400" title="Sin la cuenta de cobro activa, los pases son gratis">Gratis</span>
              <span v-else class="text-xs text-slate-400">{{ passPrice(m.effectiveSheetPriceCents) }} / {{ passPrice(m.effectiveVideoPriceCents) }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
