<script setup lang="ts">
import { computed, ref } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import type { SheetQueueDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { sheetOpenCheckShort, sheetOpenHint } from '@/components/sheet/sheetOpen';
import {
  elapsed,
  groupSheetQueue,
  queuePositions,
  sheetAlertKind,
  sheetLabels,
  sheetTone,
  type SheetCounts,
  type SheetFilter,
  type SheetState,
} from './liveDownloads';

/**
 * La cola de actas pedidas a la federación, partido a partido y agrupada por liga y jornada, con su filtro por estado,
 * la pausa si la hay y los botones para limpiarla o vaciarla.
 */
const props = defineProps<{
  sheets: SheetQueueDto;
  sheetState: SheetState | null;
  sheetCounts: SheetCounts | null;
  sheetTotal: number;
  sheetFinished: number;
  paused: string | null;
  busy: boolean;
  now: number;
}>();
const emit = defineEmits<{ clear: [onlyFinished: boolean] }>();

const sheetFilter = ref<SheetFilter>('all');
const groups = computed(() => groupSheetQueue(props.sheets.items, sheetFilter.value));
const queuePosition = computed(() => queuePositions(props.sheets.items));
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="font-semibold text-slate-900">Actas pedidas a la federación</h2>
        <p class="max-w-3xl text-xs text-slate-500">
          Se piden al lanzar los datos de las ligas con «Actas de los partidos jugados». Van liga a liga y jornada a jornada (una página de jornada sirve para
          todas sus actas) y siempre por detrás de las que abre un usuario. asturfutbol.es cierra la sesión si se le piden muchas seguidas, así que van en
          tandas<template v-if="sheets.maxPerBurst"> de {{ sheets.maxPerBurst }}</template> con un descanso entre ellas, con un tope de
          {{ sheets.maxPerHour }} por hora<template v-if="sheets.maxPerDay > 0"> y {{ sheets.maxPerDay }} al día</template>. La cola se guarda y sigue tras
          reiniciar la API.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-ghost btn-sm py-1.5" :disabled="busy || sheetFinished === 0" @click="emit('clear', true)">Limpiar terminadas</button>
        <button type="button" class="btn-ghost-danger btn-sm py-1.5" :disabled="busy || sheets.pending === 0" @click="emit('clear', false)">
          <Icon icon="trash" class="h-3 w-3" />Vaciar cola
        </button>
      </div>
    </div>

    <Alert v-if="paused && sheetState" :kind="sheetAlertKind[sheetState.tone]" class="mt-4">
      <strong>{{ sheetState.title }}.</strong> {{ sheetState.text }}
    </Alert>

    <div v-if="sheetCounts && sheetTotal" class="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Estado">
      <button
        type="button"
        class="rounded-full border px-3 py-1 text-xs"
        :class="sheetFilter === 'all' ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600 hover:border-brand-400/60'"
        @click="sheetFilter = 'all'"
      >Todas · {{ sheetTotal }}</button>
      <button
        v-for="(count, status) in sheetCounts"
        :key="status"
        type="button"
        class="rounded-full border px-3 py-1 text-xs"
        :class="sheetFilter === status ? 'border-brand-400 bg-action text-white' : 'border-line text-slate-600 hover:border-brand-400/60'"
        :disabled="count === 0"
        @click="sheetFilter = status"
      >{{ sheetLabels[status] }} · {{ count }}</button>
    </div>

    <EmptyState v-if="!sheetTotal" class="mt-4" icon="download" compact>
      No hay actas pedidas. Lanza los datos de las ligas con «Actas de los partidos jugados» marcado.
    </EmptyState>

    <!-- Con más de 5 jornadas, la lista va en su propio scroll (cabecera de cada jornada fija) para no alargar la página. -->
    <div v-else class="mt-4 space-y-4" :class="groups.length > 5 ? 'max-h-[75vh] overflow-y-auto overscroll-contain pr-1' : ''">
      <div v-for="group in groups" :key="group.key" class="rounded-xl border border-line" :class="group.active ? 'border-brand-400 shadow-card' : ''">
        <header class="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-t-xl border-b border-line bg-surface-2 px-3 py-2">
          <p class="min-w-0 break-words text-sm font-semibold text-slate-900">{{ group.competition }} · Jornada {{ group.matchday }}</p>
          <span class="shrink-0 text-xs tabular-nums text-slate-500">
            {{ group.done }}/{{ group.items.length }} guardadas<template v-if="group.open"> · <span class="text-warning-strong">{{ group.open }} sin cerrar</span></template>
          </span>
        </header>
        <ul class="divide-y divide-line">
          <li v-for="item in group.items" :key="item.matchId" class="grid grid-cols-1 gap-2 px-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center" :class="item.status === 'downloading' ? 'bg-brand-500/10' : ''">
            <!-- En móvil no caben los dos nombres a los lados del marcador: el marcador arriba y cada equipo en su línea. -->
            <div class="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
              <span class="flex min-w-0 flex-row-reverse items-center justify-end gap-2 text-left sm:flex-row sm:text-right"><span class="min-w-0 break-words text-slate-800">{{ item.home.name }}</span><TeamCrest :src="item.home.crestUrl" :name="item.home.name" size="sm" /></span>
              <RouterLink :to="{ name: 'match', params: { matchId: item.matchId } }" class="row-start-1 justify-self-start rounded-md bg-surface-2 px-2 py-0.5 text-center font-figures font-bold tabular-nums text-slate-900 hover:text-accent-400 sm:row-start-auto sm:justify-self-auto">
                {{ item.homeGoals !== null ? `${item.homeGoals} - ${item.awayGoals}` : 'vs' }}
                <span class="block text-2xs font-normal text-slate-500">{{ formatKickoff(item.kickoffAt) }}</span>
              </RouterLink>
              <span class="flex min-w-0 items-center gap-2"><TeamCrest :src="item.away.crestUrl" :name="item.away.name" size="sm" /><span class="min-w-0 break-words text-slate-800">{{ item.away.name }}</span></span>
            </div>
            <div class="flex min-w-0 items-center gap-2 sm:justify-end">
              <span v-if="item.status === 'downloading'" class="busy-spinner h-3.5 w-3.5 shrink-0 text-brand-500" aria-hidden="true" />
              <Badge :tone="sheetTone[item.status]" class="shrink-0" :title="item.status === 'provisional' ? sheetOpenHint : undefined">
                <Icon v-if="item.status === 'provisional'" icon="hourglass-half" class="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                {{ sheetLabels[item.status] }}<template v-if="item.status === 'pending' && queuePosition.get(item.matchId)"> · #{{ queuePosition.get(item.matchId) }}</template>
              </Badge>
              <span v-if="item.status === 'provisional'" class="min-w-0 break-words text-xs text-slate-500">
                {{ item.detail }}
                <span v-if="item.sheetCheckedAt || item.sheetNextCheckAt" class="block text-2xs">{{ sheetOpenCheckShort(item.sheetCheckedAt, item.sheetNextCheckAt) }}</span>
              </span>
              <span v-else-if="item.detail" class="min-w-0 break-words text-xs text-slate-500">{{ item.detail }}</span>
              <span v-else-if="item.status === 'downloading' && item.startedAt" class="text-xs text-slate-500">{{ elapsed(item.startedAt, now) }}</span>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
