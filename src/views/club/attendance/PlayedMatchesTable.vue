<script setup lang="ts">
import { toRef } from 'vue';
import { offField } from '@/components/attendance/boxOfficeTeams';
import { hasNoRival, ownKindLabel } from '@/components/attendance/ownMatch';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import FitBox from '@/components/ui/FitBox.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { useSort } from '@/composables/useSort';
import type { MatchAttendanceDto } from '@/types/attendance';
import { formatKickoff, formatMoney } from '@/utils/format';
import { fixture, liveLink, number, result, type Figures } from './clubAttendance';
import EmptyState from '@/components/ui/EmptyState.vue';

/**
 * «Partidos jugados en casa»: los jugados (y el de hoy) con sus cifras, ordenables, y el total apuntado. En ancho es una
 * tabla; si no cabe, cada partido es un bloque con sus cifras debajo.
 */
const props = defineProps<{
  rows: MatchAttendanceDto[];
  pickedId: string | null;
  showTeamNames: boolean;
  /** Los partidos apuntados y lo que suman. */
  season: { count: number; total: Figures };
  seasonSummary: string;
  currency: string;
}>();
const emit = defineEmits<{ pick: [matchId: string]; correct: [match: MatchAttendanceDto] }>();

const money = (cents: number) => formatMoney(cents, props.currency);

type SortKey = 'match' | 'people' | 'tickets' | 'revenue';
const { sorted, sortBy, state } = useSort<MatchAttendanceDto, SortKey>(
  toRef(props, 'rows'),
  {
    match: (m) => Date.parse(m.match.kickoffAt),
    people: (m) => m.spectators,
    tickets: (m) => (m.recorded ? m.ticketsSold : null),
    revenue: (m) => (m.recorded ? m.revenueCents : null),
  },
  'match',
);
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Partidos jugados en casa</h2>
    <p class="mt-1 text-xs text-slate-500">{{ seasonSummary }}</p>

    <EmptyState v-if="rows.length === 0" icon="ticket" compact class="mt-4">Todavía no se ha jugado ningún partido en casa.</EmptyState>

    <!-- En ancho, tabla; si no cabe, cada partido es un bloque con sus cifras debajo. -->
    <FitBox v-else :steps="[[], ['stacked']]" class="group/att mt-3 overflow-x-hidden data-[stacked]:overflow-x-auto">
      <table class="min-w-full text-sm group-data-[stacked]/att:block">
        <thead class="text-xs uppercase tracking-wide text-slate-500 group-data-[stacked]/att:hidden">
          <tr>
            <SortHeader class="py-2 pr-3 text-left" label="Partido" title="Fecha del partido" v-bind="state('match')" @sort="sortBy('match')" />
            <SortHeader class="px-2 py-2 text-right" label="Personas" title="Con entrada y sin ella" v-bind="state('people')" @sort="sortBy('people')" />
            <SortHeader class="px-2 py-2 text-right" label="Entradas" title="Entradas vendidas" v-bind="state('tickets')" @sort="sortBy('tickets')" />
            <SortHeader class="px-2 py-2 text-right" label="Recaudación" v-bind="state('revenue')" @sort="sortBy('revenue')" />
            <th class="py-2 pl-2" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 group-data-[stacked]/att:block">
          <tr
            v-for="m in sorted"
            :key="m.matchId"
            :class="m.matchId === pickedId ? 'bg-brand-500/10' : ''"
            class="group-data-[stacked]/att:flex group-data-[stacked]/att:flex-wrap group-data-[stacked]/att:items-center group-data-[stacked]/att:gap-x-4 group-data-[stacked]/att:gap-y-1 group-data-[stacked]/att:py-3"
          >
            <td class="py-2 pr-3 group-data-[stacked]/att:basis-full group-data-[stacked]/att:p-0">
              <div class="flex items-start gap-2.5">
                <span class="flex shrink-0 items-center -space-x-1 pt-0.5" aria-hidden="true">
                  <TeamCrest :src="m.match.homeTeam.crestUrl" :name="m.match.homeTeam.name" :short-name="m.match.homeTeam.shortName" size="xs" decorative />
                  <TeamCrest v-if="!hasNoRival(m.own)" :src="m.match.awayTeam.crestUrl" :name="m.match.awayTeam.name" :short-name="m.match.awayTeam.shortName" size="xs" decorative />
                </span>
                <div class="min-w-0">
                  <button type="button" class="tap-target break-words text-left font-medium text-slate-900 hover:underline" :aria-pressed="m.matchId === pickedId" :title="`Ver ${fixture(m)} arriba y sus cifras en el resumen`" @click="emit('pick', m.matchId)">
                    {{ fixture(m) }}<span v-if="result(m)" class="ml-1.5 font-figures font-semibold tabular-nums text-slate-600">{{ result(m) }}</span>
                  </button>
                  <p class="text-xs text-slate-500">
                    {{ formatKickoff(m.match.kickoffAt) }}<template v-if="showTeamNames"> · {{ m.teamName }}</template>
                    <Badge v-if="m.own" tone="slate" class="ml-1">{{ ownKindLabel(m.own.kind) }}</Badge>
                    <Badge v-if="m.isOpen" tone="green" class="ml-1">Abierta</Badge>
                    <Badge v-else-if="m.isToday && !m.recorded" tone="blue" class="ml-1">Hoy</Badge>
                    <Badge v-else-if="!m.recorded && !offField(m)" tone="amber" class="ml-1">Sin apuntar</Badge>
                    <Badge v-else-if="offField(m)" tone="slate" class="ml-1">{{ m.match.status === 'Cancelled' ? 'Cancelado' : 'Aplazado' }}</Badge>
                  </p>
                  <p v-if="m.notes" class="mt-0.5 break-words text-xs text-slate-500">«{{ m.notes }}»</p>
                </div>
              </div>
            </td>
            <td class="px-2 py-2 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs text-slate-500 group-data-[stacked]/att:inline">Personas: </span>{{ m.spectators !== null ? number(m.spectators) : '—' }}
            </td>
            <td class="px-2 py-2 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs text-slate-500 group-data-[stacked]/att:inline">Entradas: </span>{{ m.recorded ? number(m.ticketsSold) : '—' }}
            </td>
            <td class="px-2 py-2 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs text-slate-500 group-data-[stacked]/att:inline">Recaudación: </span>{{ m.recorded ? money(m.revenueCents) : '—' }}
            </td>
            <td class="whitespace-nowrap py-2 pl-2 text-right group-data-[stacked]/att:ml-auto group-data-[stacked]/att:p-0">
              <RouterLink v-if="m.isOpen" :to="liveLink(m)" class="btn-secondary btn-sm"><Icon icon="ticket" class="mr-1.5 h-3 w-3" />En directo</RouterLink>
              <button v-else-if="m.canRecord" type="button" :class="m.recorded ? 'btn-ghost' : 'btn-secondary'" class="btn-sm" @click="emit('correct', m)">
                <Icon :icon="m.recorded ? 'pen' : 'ticket'" class="mr-1.5 h-3 w-3" />{{ m.recorded ? 'Corregir' : 'Apuntar' }}
              </button>
              <button v-else type="button" class="btn-ghost btn-sm" @click="emit('pick', m.matchId)">Ver</button>
            </td>
          </tr>
        </tbody>
        <tfoot v-if="season.count > 1" class="font-semibold text-slate-900 group-data-[stacked]/att:block">
          <tr class="border-t-2 border-line group-data-[stacked]/att:flex group-data-[stacked]/att:flex-wrap group-data-[stacked]/att:items-center group-data-[stacked]/att:gap-x-4 group-data-[stacked]/att:gap-y-1 group-data-[stacked]/att:py-3">
            <td class="py-2.5 pr-3 group-data-[stacked]/att:basis-full group-data-[stacked]/att:p-0">
              Total apuntado <span class="font-normal text-slate-500">· {{ number(season.count) }} partidos</span>
            </td>
            <td class="px-2 py-2.5 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs font-normal text-slate-500 group-data-[stacked]/att:inline">Personas: </span>{{ number(season.total.people) }}
            </td>
            <td class="px-2 py-2.5 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs font-normal text-slate-500 group-data-[stacked]/att:inline">Entradas: </span>{{ number(season.total.tickets) }}
            </td>
            <td class="px-2 py-2.5 text-right tabular-nums group-data-[stacked]/att:p-0 group-data-[stacked]/att:text-left">
              <span class="hidden text-xs font-normal text-slate-500 group-data-[stacked]/att:inline">Recaudación: </span>{{ money(season.total.revenue) }}
            </td>
            <td class="group-data-[stacked]/att:hidden" />
          </tr>
        </tfoot>
      </table>
    </FitBox>
  </section>
</template>
