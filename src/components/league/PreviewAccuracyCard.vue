<script setup lang="ts">
import { computed, ref, shallowRef, useId, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import TeamPreviewAccuracy from '@/components/league/TeamPreviewAccuracy.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import CollapseRegion from '@/components/ui/collapse/CollapseRegion.vue';
import CollapseToggle from '@/components/ui/collapse/CollapseToggle.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import { usePanelCollapse } from '@/composables/usePanelCollapse';
import { useAuthStore } from '@/stores/auth';
import type { PreviewAccuracyDto } from '@/types/api';
import { RANDOM_RATE, count, exactRate, hitRate, homeRate, matchCount, missRate, percent } from '@/utils/previewAccuracy';
import LoadError from '@/components/ui/LoadError.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { previewTeamChoices } from './previewTeamChoices';

/**
 * Aciertos de la previa en pequeño. En los paneles del club, del técnico y del jugador, los de tus equipos en la temporada
 * elegida (su cuenta y sus partidos jornada a jornada); en la portada, o sin equipo, todas las ligas. El club elige el
 * equipo en un selector con todos los que lleva (también los que aún no han jugado); el técnico o el jugador con varios,
 * en unos botones. El detalle, en la pestaña de la liga. Barras en CSS para no cargar ECharts aquí. Con `collapseKey` (el
 * panel del club), se pliega.
 */
const props = withDefaults(defineProps<{ showcase?: boolean; collapseKey?: string | null }>(), { showcase: false, collapseKey: null });

const root = ref<HTMLElement | null>(null);
const { collapsible, open, toggle, bodyId } = usePanelCollapse(() => (props.showcase ? null : props.collapseKey), root);
const teamSelectId = useId();

const auth = useAuthStore();
const data = shallowRef<PreviewAccuracyDto | null>(null);
const loaded = ref(false);
// Un fallo se dice y se puede reintentar: la tarjeta no desaparece como si no hubiera aciertos que contar.
const error = ref<string | null>(null);
// Las barras crecen desde cero al llegar los datos.
const grown = ref(false);

// En los paneles, tus equipos; en la portada, lo de todos.
const teamIds = computed(() => (props.showcase ? [] : auth.myTeamIds));
const teamMode = computed(() => teamIds.value.length > 0);
const myTitle = computed(() => (auth.isClub ? 'Tu club' : 'Tu equipo'));

async function load() {
  loaded.value = false;
  error.value = null;
  try {
    data.value = await api.stats.previewAccuracy(null, null, teamIds.value);
  } catch (e) {
    data.value = null;
    error.value = errorMessage(e);
  } finally {
    loaded.value = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (grown.value = true)));
  }
}
watch(() => teamIds.value.join(), () => void load(), { immediate: true });

const total = computed(() => data.value?.total ?? null);
const mine = computed(() => (data.value?.leagues ?? []).filter((l) => auth.myCompetitionIds.includes(l.competitionId) && l.tally.matches > 0));
const width = (value: number) => (grown.value ? `${value * 100}%` : '0%');

// Los equipos que se eligen: para el club, todos los que lleva; si no, los tuyos con partidos jugados (uno por liga).
const clubPicker = computed(() => auth.isClub && (auth.club?.teams.length ?? 0) > 0);
const choices = computed(() => previewTeamChoices(data.value?.teams ?? [], clubPicker.value ? auth.club?.teams ?? [] : []));
const picked = ref<string | null>(null);
// El elegido o, si no, el primero que ya tiene aciertos (y si ninguno, el primero).
const choice = computed(() => choices.value.find((c) => c.key === picked.value) ?? choices.value.find((c) => c.entry) ?? choices.value[0] ?? null);
const selected = computed(() => choice.value?.entry ?? null);
const withEntries = computed(() => choices.value.filter((c) => c.entry));
const twoLeagues = (teamId: string) => choices.value.filter((c) => c.teamId === teamId).length > 1;
const teamOptions = computed<ChoiceOption[]>(() =>
  withEntries.value.map((c) => ({ value: c.key, label: twoLeagues(c.teamId) ? `${c.label} · ${c.hint}` : c.label })));
const clubOptions = computed<SelectOption[]>(() =>
  choices.value.map((c) => ({ value: c.key, label: c.label, hint: c.entry ? c.hint ?? undefined : 'sin partidos jugados', crest: c.crestUrl })));

const toLeague = computed(() => {
  const competition = teamMode.value ? selected.value?.competitionId : mine.value[0]?.competitionId;
  return { name: 'league', query: { vista: 'aciertos', ...(competition ? { competition } : {}) } };
});

const comparisons = computed(() => {
  const t = total.value;
  if (!t) return [];
  return [
    { key: 'previa', label: 'La previa', value: hitRate(t), bar: 'bg-win-solid', strong: true },
    { key: 'local', label: 'Siempre el local', value: homeRate(t), bar: 'bg-slate-400', strong: false },
    { key: 'azar', label: 'Al azar', value: RANDOM_RATE, bar: 'bg-slate-300', strong: false },
  ];
});
</script>

<template>
  <section v-if="!loaded || error || (data && total)" ref="root" class="overflow-hidden" :class="showcase ? 'rounded-2xl border border-line bg-surface shadow-card' : 'card'" aria-labelledby="preview-accuracy-title">
    <header :class="showcase ? 'flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-5 sm:px-6' : 'flex flex-wrap items-center justify-between gap-2'">
      <div class="min-w-0" :class="showcase ? 'max-w-2xl' : 'flex-1 basis-48'">
        <p v-if="showcase" class="eyebrow flex items-center gap-2"><Icon icon="crosshairs" class="h-3 w-3" />Aciertos de la previa</p>
        <h2 v-if="showcase" id="preview-accuracy-title" class="mt-2 flex items-center gap-1 text-balance text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          ¿Acierta la previa? Cada partido, contado.
        </h2>
        <h2 v-else id="preview-accuracy-title" class="flex items-center gap-2 font-semibold text-slate-900">
          <CollapseToggle v-if="collapsible" :open="open" :controls="bodyId" @toggle="toggle">
            <Icon icon="crosshairs" class="h-4 w-4 text-accent-400" />Aciertos de la previa
          </CollapseToggle>
          <template v-else><Icon icon="crosshairs" class="h-4 w-4 text-accent-400" />Aciertos de la previa</template>
        </h2>
      </div>
      <div class="flex items-center gap-1">
        <InfoTip v-if="teamMode" label="Cómo se cuentan los aciertos de la previa de tu equipo">
          Antes de cada partido, la previa calcula la probabilidad de victoria local, empate y victoria visitante solo con lo
          jugado hasta entonces. Acierta si el partido acaba como daba por más probable y falla si no. Es la misma previa que
          ve el cuerpo técnico; aquí se cuentan los partidos ya jugados de tu equipo en la temporada elegida, cada jornada con
          lo que daba (tu victoria, el empate o tu derrota) y cómo acabó. Se pone al día sola con cada jornada. Todas las
          ligas, en «Ver más».
        </InfoTip>
        <InfoTip v-else label="Cómo se cuentan los aciertos de la previa">
          Antes de cada partido, la previa calcula la probabilidad de victoria local, empate y victoria visitante solo con lo
          jugado hasta entonces. Acierta si el partido acaba como daba por más probable y falla si no. Es la misma previa que
          ve el cuerpo técnico; aquí se cuentan todos los partidos ya jugados de la temporada, de todas las ligas. «Siempre el
          local» es lo que acertaría quien diera siempre por ganador al equipo de casa; «al azar», quien eligiera sin mirar.
        </InfoTip>
        <RouterLink :to="toLeague" :class="showcase ? 'btn-secondary' : 'tap-target text-xs font-medium text-accent-400 hover:underline'">
          {{ showcase ? 'Ver liga a liga' : 'Ver más' }}
        </RouterLink>
      </div>
    </header>

    <CollapseRegion :id="bodyId" :open="open" :collapsible="collapsible">
      <LoadingState v-if="!loaded" label="Contando los aciertos de la previa" :class="showcase ? 'p-5 sm:p-6' : 'mt-3'">
        <div class="space-y-3">
          <div class="skeleton h-10 w-40 max-w-full" />
          <div class="skeleton h-3 rounded-full" />
          <div v-for="row in 3" :key="row" class="skeleton h-4" />
        </div>
      </LoadingState>

      <LoadError v-else-if="error" :class="showcase ? 'm-5 sm:m-6' : 'mt-3'" :message="error" :on-retry="load" />

      <!-- Tus equipos -->
      <template v-else-if="teamMode">
        <!-- El club elige entre todos sus equipos, siempre a la vista para saber de cuál son los aciertos. -->
        <div v-if="clubPicker && choice" class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <label :for="teamSelectId" class="text-sm font-medium text-slate-700">Equipo</label>
          <SearchSelect
            :id="teamSelectId"
            class="min-w-0 flex-1 basis-56 sm:max-w-sm"
            size="sm"
            :model-value="choice.key"
            :options="clubOptions"
            @update:model-value="picked = $event === null ? null : String($event)"
          />
        </div>
        <p v-if="!selected" class="mt-3 text-sm text-slate-500">
          <template v-if="clubPicker && choice">{{ choice.label }} todavía no tiene</template>
          <template v-else>{{ teamIds.length === 1 ? 'Tu equipo todavía no tiene' : 'Tus equipos todavía no tienen' }}</template>
          partidos jugados {{ data?.seasonLabel ? `en la temporada ${data.seasonLabel}` : 'esta temporada' }}: los aciertos se cuentan desde la primera jornada.
        </p>
        <div v-else class="mt-3 space-y-4">
          <ChoiceToggle v-if="!clubPicker && withEntries.length > 1" :model-value="choice!.key" :options="teamOptions" label="Equipo" size="xs" min-item="9rem" @update:model-value="picked = $event" />
          <TeamPreviewAccuracy :key="choice!.key" :entry="selected" :title="myTitle" :season-label="data?.seasonLabel" :compact="choices.length > 1" />
        </div>
      </template>

      <p v-else-if="total && total.matches === 0" class="text-sm text-slate-500" :class="showcase ? 'p-5 sm:p-6' : 'mt-3'">
        Todavía no hay partidos jugados {{ data?.seasonLabel ? `en la temporada ${data.seasonLabel}` : 'esta temporada' }}: los aciertos se cuentan desde la primera jornada.
      </p>

      <div v-else-if="total" class="@container" :class="showcase ? 'p-5 sm:p-6' : 'mt-3'">
        <div class="grid grid-cols-1 gap-x-8 gap-y-5 @2xl:grid-cols-2">
          <!-- Acertó y falló, con la barra de los dos -->
          <div>
            <div class="flex flex-wrap items-end gap-x-6 gap-y-2">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-win"><Icon icon="circle-check" class="mr-1 h-3 w-3" />Acertó</p>
                <p class="font-figures text-5xl font-extrabold leading-none text-slate-900">{{ percent(hitRate(total)) }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-loss"><Icon icon="circle-xmark" class="mr-1 h-3 w-3" />Falló</p>
                <p class="font-figures text-3xl font-extrabold leading-none text-slate-500">{{ percent(missRate(total)) }}</p>
              </div>
            </div>
            <div class="mt-3 flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" :aria-label="`Acertó ${count(total.hits)} y falló ${count(total.misses)} de ${matchCount(total.matches)}`">
              <div class="h-full bg-win-solid transition-[width] duration-700 ease-out" :style="{ width: width(hitRate(total)) }" />
              <div class="h-full bg-loss-solid transition-[width] duration-700 ease-out" :style="{ width: width(missRate(total)) }" />
            </div>
            <p class="mt-2 text-xs text-slate-500">
              {{ count(total.hits) }} de {{ matchCount(total.matches) }} {{ total.matches === 1 ? 'jugado' : 'jugados' }}<template v-if="data?.seasonLabel"> · temporada {{ data.seasonLabel }}</template>
              · {{ data?.leagues.length }} {{ data?.leagues.length === 1 ? 'liga' : 'ligas' }} · resultado exacto en el {{ percent(exactRate(total)) }}
            </p>
          </div>

          <!-- Frente a lo que acertaría cualquiera sin la previa -->
          <ul class="space-y-2.5 self-center" aria-label="Frente a otras formas de adivinar">
            <!-- En estrecho, la barra debajo de su nombre y a todo el ancho; con sitio, en la misma fila -->
            <li v-for="item in comparisons" :key="item.key" class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm @sm:grid-cols-[minmax(6.5rem,auto)_1fr_auto]">
              <span :class="item.strong ? 'font-semibold text-slate-900' : 'text-slate-600'">{{ item.label }}</span>
              <span class="col-span-2 row-start-2 h-2 overflow-hidden rounded-full bg-surface-2 @sm:col-span-1 @sm:col-start-2 @sm:row-start-1">
                <span class="block h-full rounded-full transition-[width] duration-700 ease-out" :class="item.bar" :style="{ width: width(item.value) }" />
              </span>
              <span class="w-12 text-right font-figures @sm:col-start-3" :class="item.strong ? 'font-bold text-slate-900' : 'text-slate-600'">{{ percent(item.value) }}</span>
            </li>
          </ul>
        </div>

        <!-- Las ligas de tus equipos -->
        <ul v-if="mine.length" class="mt-5 space-y-2 border-t border-line pt-4">
          <li v-for="league in mine" :key="league.competitionId" class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <RouterLink :to="{ name: 'league', query: { vista: 'aciertos', competition: league.competitionId } }" class="min-w-0 break-words font-medium text-slate-900 hover:text-accent-400">
              <span class="mr-1 text-xs font-semibold uppercase tracking-wide text-accent-400">Tu liga</span> {{ league.name }}
            </RouterLink>
            <span class="ml-auto flex shrink-0 items-center gap-2 text-xs text-slate-500">
              <span class="flex h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                <span class="h-full bg-win-solid" :style="{ width: width(hitRate(league.tally)) }" />
                <span class="h-full bg-loss-solid" :style="{ width: width(missRate(league.tally)) }" />
              </span>
              <strong class="font-figures text-slate-900">{{ percent(hitRate(league.tally)) }}</strong>
              ({{ count(league.tally.hits) }} de {{ count(league.tally.matches) }})
            </span>
          </li>
        </ul>
      </div>
    </CollapseRegion>
  </section>
</template>
