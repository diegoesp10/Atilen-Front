<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { api } from '@/api';
import InfoTip from '@/components/ui/InfoTip.vue';
import { useAuthStore } from '@/stores/auth';
import type { PreviewAccuracyDto } from '@/types/api';
import { RANDOM_RATE, count, exactRate, hitRate, homeRate, missRate, percent } from '@/utils/previewAccuracy';
import LoadingState from '@/components/ui/loading/LoadingState.vue';

/**
 * Aciertos de la previa en pequeño: en los paneles del club, del técnico y del jugador, y en la portada sin sesión. Todas
 * las ligas de la temporada elegida y, con cuenta, las de tus equipos; el detalle, en la pestaña de la liga. Barras en CSS
 * para no cargar ECharts aquí.
 */
withDefaults(defineProps<{ showcase?: boolean }>(), { showcase: false });

const auth = useAuthStore();
const data = shallowRef<PreviewAccuracyDto | null>(null);
const loaded = ref(false);
// Las barras crecen desde cero al llegar los datos.
const grown = ref(false);

onMounted(async () => {
  try {
    data.value = await api.stats.previewAccuracy();
  } catch {
    data.value = null;
  } finally {
    loaded.value = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (grown.value = true)));
  }
});

const total = computed(() => data.value?.total ?? null);
const mine = computed(() => (data.value?.leagues ?? []).filter((l) => auth.myCompetitionIds.includes(l.competitionId) && l.tally.matches > 0));
const width = (value: number) => (grown.value ? `${value * 100}%` : '0%');
const toLeague = computed(() => ({ name: 'league', query: { vista: 'aciertos', ...(mine.value[0] ? { competition: mine.value[0].competitionId } : {}) } }));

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
  <section v-if="!loaded || (data && total)" class="overflow-hidden" :class="showcase ? 'rounded-2xl border border-line bg-surface shadow-card' : 'card'" aria-labelledby="preview-accuracy-title">
    <header :class="showcase ? 'flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-5 sm:px-6' : 'flex flex-wrap items-center justify-between gap-2'">
      <div class="min-w-0" :class="showcase ? 'max-w-2xl' : ''">
        <p v-if="showcase" class="eyebrow flex items-center gap-2"><Icon icon="crosshairs" class="h-3 w-3" />Aciertos de la previa</p>
        <h2 v-if="showcase" id="preview-accuracy-title" class="mt-2 flex items-center gap-1 text-balance text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          ¿Acierta la previa? Cada partido, contado.
        </h2>
        <h2 v-else id="preview-accuracy-title" class="flex items-center gap-2 font-semibold text-slate-900">
          <Icon icon="crosshairs" class="h-4 w-4 text-accent-400" />Aciertos de la previa
        </h2>
      </div>
      <div class="flex items-center gap-1">
        <InfoTip label="Cómo se cuentan los aciertos de la previa">
          Antes de cada partido, la previa calcula la probabilidad de victoria local, empate y victoria visitante solo con lo
          jugado hasta entonces. Acierta si el partido acaba como daba por más probable y falla si no. Es la misma previa que
          ve el cuerpo técnico; aquí se cuentan todos los partidos ya jugados de la temporada, de todas las ligas. «Siempre el
          local» es lo que acertaría quien diera siempre por ganador al equipo de casa; «al azar», quien eligiera sin mirar.
        </InfoTip>
        <RouterLink :to="toLeague" :class="showcase ? 'btn-secondary' : 'text-xs font-medium text-accent-400 hover:underline'">
          {{ showcase ? 'Ver liga a liga' : 'Ver más' }}
        </RouterLink>
      </div>
    </header>

    <LoadingState v-if="!loaded" label="Contando los aciertos de la previa" :class="showcase ? 'p-5 sm:p-6' : 'mt-3'">
      <div class="space-y-3">
        <div class="skeleton h-10 w-40 max-w-full" />
        <div class="skeleton h-3 rounded-full" />
        <div v-for="row in 3" :key="row" class="skeleton h-4" />
      </div>
    </LoadingState>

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
          <div class="mt-3 flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" :aria-label="`Acertó ${count(total.hits)} y falló ${count(total.misses)} de ${count(total.matches)} partidos`">
            <div class="h-full bg-win-solid transition-[width] duration-700 ease-out" :style="{ width: width(hitRate(total)) }" />
            <div class="h-full bg-loss-solid transition-[width] duration-700 ease-out" :style="{ width: width(missRate(total)) }" />
          </div>
          <p class="mt-2 text-xs text-slate-500">
            {{ count(total.hits) }} de {{ count(total.matches) }} partidos jugados<template v-if="data?.seasonLabel"> · temporada {{ data.seasonLabel }}</template>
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
  </section>
</template>
