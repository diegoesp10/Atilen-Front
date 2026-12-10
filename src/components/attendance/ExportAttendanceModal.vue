<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import FitBox from '@/components/ui/FitBox.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import Modal from '@/components/ui/Modal.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import SortHeader from '@/components/ui/SortHeader.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import { exportFileName, saveFile } from '@/components/attendance/exportFile';
import { fixtureName, hasNoRival, ownCaption } from '@/components/attendance/ownMatch';
import { useSort } from '@/composables/useSort';
import { formatDate, formatMoney, formatTime } from '@/utils/format';
import type { AttendanceExportFormat, ClubAttendanceTeamDto, MatchAttendanceDto } from '@/types/attendance';

// Exportar la taquilla: se eligen el equipo (o todo el club) y, en una tabla, los partidos con taquilla apuntada que
// entran, con lo que suman los marcados al pie; el archivo (libro de Excel o CSV) lo arma la API. Con todos marcados se
// pide la temporada entera, y el archivo se llama como ella.
const props = withDefaults(
  defineProps<{
    open: boolean;
    /** Los partidos con taquilla apuntada de todos los equipos del club. */
    matches: MatchAttendanceDto[];
    teams: ClubAttendanceTeamDto[];
    /** El equipo elegido en la página; '' o null, todo el club. */
    teamId: string | null;
    seasonLabel: string | null;
    /** El partido elegido a mano en la página: si tiene taquilla, sale marcado solo él. */
    preferredId: string | null;
    currency?: string;
  }>(),
  { currency: 'EUR' },
);
const emit = defineEmits<{ close: [] }>();

const team = ref('');
const format = ref<AttendanceExportFormat>('xlsx');
const chosen = ref(new Set<string>());
const busy = ref(false);
const error = ref<string | null>(null);

const manyTeams = computed(() => props.teams.length > 1);
const teamName = computed(() => props.teams.find((t) => t.teamId === team.value)?.teamName ?? null);
const list = computed(() => props.matches.filter((m) => !team.value || m.teamId === team.value));
const showTeam = computed(() => manyTeams.value && !team.value);

const teamSelect = computed<SelectOption[]>(() => {
  const count = (teamId?: string) => `${props.matches.filter((m) => !teamId || m.teamId === teamId).length} con taquilla`;
  return [
    { value: '', label: 'Todo el club', icon: 'layer-group', iconClass: 'bg-brand-500/10 text-brand-500', hint: count() },
    ...props.teams.map((t) => ({ value: t.teamId, label: t.teamName, crest: t.crestUrl, hint: count(t.teamId) })),
  ];
});

const formatOptions: ChoiceOption<AttendanceExportFormat>[] = [
  { value: 'xlsx', label: 'Excel', icon: 'file-excel', title: 'Libro de Excel con tres hojas: resumen, partidos y entradas' },
  { value: 'csv', label: 'CSV', icon: 'file-csv', title: 'Una hoja de texto para cualquier programa, con una línea por tipo de entrada' },
];

// Cada vez que se abre: el equipo de la página y, si en ella se eligió un partido con taquilla, solo ese; si no, todos.
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    error.value = null;
    team.value = props.teamId && props.teams.some((t) => t.teamId === props.teamId) ? props.teamId : '';
    const preferred = list.value.find((m) => m.matchId === props.preferredId);
    chosen.value = new Set(preferred ? [preferred.matchId] : list.value.map((m) => m.matchId));
  },
  { immediate: true },
);

function chooseTeam(value: string) {
  team.value = value;
  chosen.value = new Set(list.value.map((m) => m.matchId));
}

const isChosen = (m: MatchAttendanceDto) => chosen.value.has(m.matchId);
const chosenRows = computed(() => list.value.filter(isChosen));
const allChosen = computed(() => list.value.length > 0 && chosenRows.value.length === list.value.length);
const someChosen = computed(() => chosenRows.value.length > 0 && !allChosen.value);

function toggle(matchId: string) {
  const next = new Set(chosen.value);
  if (!next.delete(matchId)) next.add(matchId);
  chosen.value = next;
}
function chooseAll(on: boolean) {
  chosen.value = new Set(on ? list.value.map((m) => m.matchId) : []);
}

const fixture = (m: MatchAttendanceDto) => fixtureName(m.match, m.own);
const result = (m: MatchAttendanceDto) =>
  m.match.homeGoals !== null && m.match.awayGoals !== null ? `${m.match.homeGoals} - ${m.match.awayGoals}` : null;
const caption = (m: MatchAttendanceDto) => (m.own ? ownCaption(m.own) : m.match.matchday > 0 ? `Jornada ${m.match.matchday}` : null);
const money = (cents: number) => formatMoney(cents, props.currency);
const number = (value: number) => value.toLocaleString('es-ES');

type SortKey = 'date' | 'match' | 'team' | 'people' | 'tickets' | 'revenue';
const { sorted, sortBy, state } = useSort<MatchAttendanceDto, SortKey>(
  list,
  {
    date: (m) => Date.parse(m.match.kickoffAt),
    match: (m) => fixture(m),
    team: (m) => m.teamName,
    people: (m) => m.spectators,
    tickets: (m) => m.ticketsSold,
    revenue: (m) => m.revenueCents,
  },
  'date',
  { ascendingFirst: ['match', 'team'] },
);

const totals = computed(() =>
  chosenRows.value.reduce(
    (sum, m) => ({ people: sum.people + (m.spectators ?? 0), tickets: sum.tickets + m.ticketsSold, revenue: sum.revenue + m.revenueCents }),
    { people: 0, tickets: 0, revenue: 0 },
  ),
);

// Los partidos que van al archivo: null = toda la temporada (del equipo elegido).
const ids = computed<string[] | null>(() => (allChosen.value ? null : chosenRows.value.map((m) => m.matchId)));
const canExport = computed(() => chosenRows.value.length > 0);
const fileName = computed(() =>
  exportFileName(format.value, props.seasonLabel, teamName.value, ids.value === null ? null : chosenRows.value),
);
const exportLabel = computed(() => {
  const n = chosenRows.value.length;
  return n === 0 ? 'Exportar' : `Exportar ${n} ${n === 1 ? 'partido' : 'partidos'}`;
});

async function download() {
  if (!canExport.value || busy.value) return;
  busy.value = true;
  error.value = null;
  try {
    const blob = await api.attendance.export(format.value, team.value || null, ids.value);
    saveFile(blob, format.value, fileName.value);
    emit('close');
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Modal :open="open" title="Exportar la taquilla" size="xl" @close="emit('close')">
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div v-if="manyTeams" class="min-w-0">
          <label class="label" for="attendance-export-team">Equipo</label>
          <SearchSelect
            id="attendance-export-team"
            :model-value="team"
            :options="teamSelect"
            aria-label="Equipo que exportar"
            :disabled="busy"
            @update:model-value="chooseTeam(String($event ?? ''))"
          />
        </div>
        <p v-else class="min-w-0 self-center text-sm text-slate-600">
          Temporada {{ seasonLabel ?? 'actual' }}<template v-if="teams[0]"> · {{ teams[0].teamName }}</template>
        </p>
        <div class="min-w-0">
          <div class="label flex items-center gap-1">
            Formato
            <InfoTip class="-my-1" label="Qué lleva cada formato">
              <strong>Excel</strong>: un libro con tres hojas. «Resumen», con las cifras de lo que exportas (personas,
              entradas, recaudación, medias, por equipo si son varios y por tipo de entrada); «Partidos», uno por línea con
              sus cifras y los totales; y «Entradas», cada tipo de entrada de cada partido. Las cifras van como números y
              euros, listas para sumar, filtrar o hacer gráficos.<br /><br />
              <strong>CSV</strong>: una hoja de texto que abre cualquier programa, con una línea por tipo de entrada de cada
              partido y los totales al final.
            </InfoTip>
          </div>
          <ChoiceToggle v-model="format" :options="formatOptions" label="Formato del archivo" min-item="7rem" :disabled="busy" />
        </div>
      </div>

      <p v-if="list.length === 0" class="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-slate-500">
        {{ teamName ? `${teamName} no tiene` : 'No hay' }} partidos con la taquilla apuntada en la temporada {{ seasonLabel ?? 'actual' }}.
      </p>

      <div v-else class="overflow-hidden rounded-xl border border-line">
        <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-surface-2 px-3 py-2">
          <p class="text-sm text-slate-700" aria-live="polite">
            <span class="font-semibold tabular-nums text-slate-900">{{ chosenRows.length }}</span> de {{ list.length }}
            {{ list.length === 1 ? 'partido marcado' : 'partidos marcados' }}
          </p>
          <button type="button" class="btn-ghost btn-sm" :disabled="busy" @click="chooseAll(!allChosen)">
            <Icon :icon="allChosen ? 'xmark' : 'check-double'" class="mr-1.5 h-3 w-3" />{{ allChosen ? 'Quitar todos' : 'Marcar todos' }}
          </button>
        </div>

        <!-- La tabla se desplaza dentro de la ventana con la cabecera y los totales a la vista; si no cabe a lo ancho,
             cada partido es una ficha con su casilla y sus cifras debajo. -->
        <FitBox :steps="[[], ['stacked']]" class="group/exp max-h-[min(24rem,calc(100dvh-22rem))] overflow-y-auto overflow-x-hidden data-[stacked]:overflow-x-auto">
          <table class="min-w-full border-separate border-spacing-0 text-sm group-data-[stacked]/exp:block">
            <thead class="text-xs text-slate-500 group-data-[stacked]/exp:hidden">
              <tr class="[&>th]:sticky [&>th]:top-0 [&>th]:z-[1] [&>th]:bg-surface [&>th]:shadow-[inset_0_-1px_0_var(--color-line)]">
                <th scope="col" class="w-10 py-2.5 pl-3 pr-1 text-left">
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-brand-500"
                    :checked="allChosen"
                    :indeterminate="someChosen"
                    :disabled="busy"
                    aria-label="Marcar todos los partidos"
                    @change="chooseAll(!allChosen)"
                  />
                </th>
                <SortHeader class="px-2 py-2.5 text-left" label="Fecha" v-bind="state('date')" @sort="sortBy('date')" />
                <SortHeader class="px-2 py-2.5 text-left" label="Partido" v-bind="state('match')" @sort="sortBy('match')" />
                <SortHeader v-if="showTeam" class="px-2 py-2.5 text-left" label="Equipo" v-bind="state('team')" @sort="sortBy('team')" />
                <SortHeader class="px-2 py-2.5 text-right" label="Personas" title="Con entrada y sin ella" v-bind="state('people')" @sort="sortBy('people')" />
                <SortHeader class="px-2 py-2.5 text-right" label="Entradas" title="Entradas vendidas" v-bind="state('tickets')" @sort="sortBy('tickets')" />
                <SortHeader class="py-2.5 pl-2 pr-3 text-right" label="Recaudación" v-bind="state('revenue')" @sort="sortBy('revenue')" />
              </tr>
            </thead>
            <tbody class="group-data-[stacked]/exp:block [&>tr+tr>td]:border-t [&>tr+tr>td]:border-line group-data-[stacked]/exp:[&>tr+tr>td]:border-t-0">
              <tr
                v-for="m in sorted"
                :key="m.matchId"
                class="cursor-pointer transition-colors hover:bg-surface-2 group-data-[stacked]/exp:flex group-data-[stacked]/exp:flex-wrap group-data-[stacked]/exp:items-start group-data-[stacked]/exp:gap-x-3 group-data-[stacked]/exp:gap-y-1 group-data-[stacked]/exp:px-3 group-data-[stacked]/exp:py-2.5 group-data-[stacked]/exp:[&+tr]:border-t group-data-[stacked]/exp:[&+tr]:border-line"
                :class="isChosen(m) ? 'bg-brand-500/5' : ''"
                @click="toggle(m.matchId)"
              >
                <td class="py-2.5 pl-3 pr-1 align-top group-data-[stacked]/exp:p-0 group-data-[stacked]/exp:pt-0.5">
                  <input
                    type="checkbox"
                    class="mt-0.5 h-4 w-4 accent-brand-500"
                    :checked="isChosen(m)"
                    :disabled="busy"
                    :aria-label="`Exportar ${fixture(m)}`"
                    @click.stop
                    @change="toggle(m.matchId)"
                  />
                </td>
                <td class="whitespace-nowrap px-2 py-2.5 align-top group-data-[stacked]/exp:hidden">
                  <span class="block font-medium tabular-nums text-slate-900">{{ formatDate(m.match.kickoffAt) }}</span>
                  <span class="block text-xs tabular-nums text-slate-500">{{ formatTime(m.match.kickoffAt) }}</span>
                </td>
                <td class="min-w-[12rem] px-2 py-2.5 align-top group-data-[stacked]/exp:min-w-0 group-data-[stacked]/exp:flex-1 group-data-[stacked]/exp:p-0">
                  <div class="flex items-start gap-2">
                    <span class="flex shrink-0 items-center -space-x-1 pt-0.5" aria-hidden="true">
                      <TeamCrest :src="m.match.homeTeam.crestUrl" :name="m.match.homeTeam.name" :short-name="m.match.homeTeam.shortName" size="xs" decorative />
                      <TeamCrest v-if="!hasNoRival(m.own)" :src="m.match.awayTeam.crestUrl" :name="m.match.awayTeam.name" :short-name="m.match.awayTeam.shortName" size="xs" decorative />
                    </span>
                    <span class="min-w-0">
                      <span class="block break-words font-medium text-slate-900">
                        {{ fixture(m) }}<span v-if="result(m)" class="ml-1.5 whitespace-nowrap font-figures tabular-nums text-slate-600">{{ result(m) }}</span>
                      </span>
                      <span class="block text-xs text-slate-500">
                        <span class="hidden group-data-[stacked]/exp:inline">{{ formatDate(m.match.kickoffAt) }}, {{ formatTime(m.match.kickoffAt) }}<template v-if="caption(m)"> · </template></span>{{ caption(m) }}<span v-if="showTeam" class="hidden group-data-[stacked]/exp:inline"> · {{ m.teamName }}</span>
                      </span>
                    </span>
                  </div>
                </td>
                <td v-if="showTeam" class="px-2 py-2.5 align-top text-slate-700 group-data-[stacked]/exp:hidden">
                  <span class="block min-w-[8rem] break-words">{{ m.teamName }}</span>
                </td>
                <td class="whitespace-nowrap px-2 py-2.5 text-right align-top tabular-nums text-slate-900 group-data-[stacked]/exp:basis-full group-data-[stacked]/exp:p-0 group-data-[stacked]/exp:pl-7 group-data-[stacked]/exp:text-left group-data-[stacked]/exp:text-xs group-data-[stacked]/exp:text-slate-600">
                  {{ number(m.spectators ?? 0) }}<span class="hidden group-data-[stacked]/exp:inline"> personas · {{ number(m.ticketsSold) }} entradas · {{ money(m.revenueCents) }}</span>
                </td>
                <td class="whitespace-nowrap px-2 py-2.5 text-right align-top tabular-nums text-slate-900 group-data-[stacked]/exp:hidden">{{ number(m.ticketsSold) }}</td>
                <td class="whitespace-nowrap py-2.5 pl-2 pr-3 text-right align-top font-medium tabular-nums text-slate-900 group-data-[stacked]/exp:hidden">{{ money(m.revenueCents) }}</td>
              </tr>
            </tbody>
            <tfoot class="group-data-[stacked]/exp:block">
              <tr class="font-semibold text-slate-900 [&>td]:sticky [&>td]:bottom-0 [&>td]:bg-surface-2 [&>td]:shadow-[inset_0_1px_0_var(--color-line)] group-data-[stacked]/exp:flex group-data-[stacked]/exp:flex-wrap group-data-[stacked]/exp:gap-x-1.5 group-data-[stacked]/exp:border-t group-data-[stacked]/exp:border-line group-data-[stacked]/exp:bg-surface-2 group-data-[stacked]/exp:px-3 group-data-[stacked]/exp:py-2.5 group-data-[stacked]/exp:[&>td]:static group-data-[stacked]/exp:[&>td]:shadow-none">
                <td :colspan="showTeam ? 4 : 3" class="py-2.5 pl-3 pr-2 text-left text-xs uppercase tracking-wide text-slate-500 group-data-[stacked]/exp:basis-full group-data-[stacked]/exp:p-0">
                  Lo marcado
                </td>
                <td class="whitespace-nowrap px-2 py-2.5 text-right tabular-nums group-data-[stacked]/exp:p-0">
                  {{ number(totals.people) }}<span class="hidden font-normal text-slate-600 group-data-[stacked]/exp:inline"> personas ·</span>
                </td>
                <td class="whitespace-nowrap px-2 py-2.5 text-right tabular-nums group-data-[stacked]/exp:p-0">
                  {{ number(totals.tickets) }}<span class="hidden font-normal text-slate-600 group-data-[stacked]/exp:inline"> entradas ·</span>
                </td>
                <td class="whitespace-nowrap py-2.5 pl-2 pr-3 text-right tabular-nums group-data-[stacked]/exp:p-0">{{ money(totals.revenue) }}</td>
              </tr>
            </tfoot>
          </table>
        </FitBox>
      </div>

      <Alert v-if="error" kind="error">{{ error }}</Alert>
    </div>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        <p v-if="canExport" class="mr-auto flex min-w-0 items-center gap-2 text-xs text-slate-500">
          <Icon :icon="format === 'xlsx' ? 'file-excel' : 'file-csv'" class="h-4 w-4 shrink-0 text-slate-400" />
          <span class="min-w-0 break-all">{{ fileName }}</span>
        </p>
        <button type="button" class="btn-ghost" :disabled="busy" @click="emit('close')">Cancelar</button>
        <button
          type="button"
          class="btn-primary"
          v-busy="busy"
          :disabled="busy || !canExport"
          :title="canExport ? undefined : 'Marca al menos un partido'"
          @click="download"
        >
          <Icon icon="download" class="mr-1.5 h-3.5 w-3.5" />{{ exportLabel }}
        </button>
      </div>
    </template>
  </Modal>
</template>
