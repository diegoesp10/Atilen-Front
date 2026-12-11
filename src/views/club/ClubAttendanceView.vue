<script setup lang="ts">
import { computed, ref, useTemplateRef, watch, type ComponentPublicInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import DoorLinkModal from '@/components/attendance/DoorLinkModal.vue';
import ExportAttendanceModal from '@/components/attendance/ExportAttendanceModal.vue';
import HomeMatchCalendar from '@/components/attendance/HomeMatchCalendar.vue';
import OwnMatchModal from '@/components/attendance/OwnMatchModal.vue';
import TicketTypesModal from '@/components/attendance/TicketTypesModal.vue';
import { useAsync } from '@/composables/useAsync';
import { useLivePoll } from '@/composables/useLivePoll';
import { useAuthStore } from '@/stores/auth';
import type { ClubAttendanceDto, MatchAttendanceDto } from '@/types/attendance';
import { formatMoney } from '@/utils/format';
import AttendanceFormModal from './attendance/AttendanceFormModal.vue';
import AttendanceSummary from './attendance/AttendanceSummary.vue';
import PlayedMatchesTable from './attendance/PlayedMatchesTable.vue';
import SelectedMatchCard from './attendance/SelectedMatchCard.vue';
import TeamBoxOfficeCard from './attendance/TeamBoxOfficeCard.vue';
import { fixture, heroStateOf } from './attendance/clubAttendance';
import { useAttendanceSeason } from './attendance/useAttendanceSeason';
import { useAttendanceSelection } from './attendance/useAttendanceSelection';
import { useBoxOfficeActions } from './attendance/useBoxOfficeActions';

// Con una taquilla abierta, lo que se cuenta en la puerta aparece aquí solo.
const LIVE_EVERY_MS = 15_000;

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
// Sin la licencia del club vigente la taquilla no se ve (lo apuntado se conserva): en vez del error, el camino a renovarla.
const LICENSE_REQUIRED = 'attendance.license_required';
const needsLicense = ref(false);
const { data, loading, error, run } = useAsync(async () => {
  needsLicense.value = false;
  try {
    return await api.attendance.get();
  } catch (e) {
    needsLicense.value = e instanceof ApiError && e.code === LICENSE_REQUIRED;
    throw e;
  }
}, { immediate: auth.isClub, redirectOnError: false });
const attendance = computed<ClubAttendanceDto | null>(() => data.value);
const currency = computed(() => attendance.value?.currency ?? 'EUR');
const money = (cents: number) => formatMoney(cents, currency.value);
const notice = ref<string | null>(null);

// El equipo y el partido elegidos (los dos en la dirección); al elegirlo en la tabla, la vista sube a su tarjeta.
const heroCard = useTemplateRef<ComponentPublicInstance>('hero');
const { teamId, teams, allMatches, selectedTeam, homeMatches, showTeamNames, teamChoices, teamBox, pickedId, picked, selected, pick, unpick, chooseTeam } =
  useAttendanceSelection(attendance, heroCard);

const heroState = computed(() => heroStateOf(selected.value));

// La temporada (la tabla) y el resumen.
const { rows, seasonSummary, summaryView, summaryOptions, season, summaryCards } = useAttendanceSeason(
  homeMatches,
  picked,
  computed(() => attendance.value?.seasonLabel),
  money,
);

function replaceRow(updated: MatchAttendanceDto) {
  const current = attendance.value;
  if (!current) return;
  const matches = current.matches.map((m) => (m.matchId === updated.matchId ? updated : m));
  // Lo último apuntado es lo que se propone en el siguiente partido.
  const lastTickets = updated.recorded && updated.tickets.length ? updated.tickets.map((t) => ({ name: t.name, priceCents: t.priceCents })) : current.lastTickets;
  data.value = { ...current, matches, lastTickets };
}

// Iniciar la recaudación, preparar las entradas, volver a abrir y el enlace de la puerta.
const {
  ticketsMode, ticketsMatch, ticketsBusy, ticketsError, ticketsInitial, ticketsLocked, openTickets, confirmTickets,
  reopening, actionError, reopen,
  door, doorMatch, doorBusy, doorError, openDoor, changeDoor, closeDoor, prepareFromDoor,
} = useBoxOfficeActions(attendance, run, notice);

// --- Apuntar o corregir a mano (con la taquilla cerrada): el formulario es AttendanceFormModal ---
const editing = ref<MatchAttendanceDto | null>(null);

// Con una taquilla abierta, la página se pone al día sola (lo que se cuenta en la puerta).
const anyOpen = computed(() => (attendance.value?.matches ?? []).some((m) => m.isOpen) && editing.value === null);
useLivePoll(async () => {
  data.value = await api.attendance.get(null, true);
}, LIVE_EVERY_MS, anyOpen);

function openCorrection(m: MatchAttendanceDto) {
  editing.value = m;
  notice.value = null;
}

// Volver de la taquilla en directo con «Corregir a mano»: se abre la corrección de ese partido.
watch(
  attendance,
  (value) => {
    if (!value || route.query.corregir !== '1') return;
    const m = value.matches.find((x) => x.matchId === route.query.partido);
    if (m?.canRecord) openCorrection(m);
    void router.replace({ query: { ...route.query, corregir: undefined } });
  },
  { immediate: true },
);

/** Guardada o borrada: la fila al día en la tabla y el aviso. */
function corrected(updated: MatchAttendanceDto, message: string) {
  replaceRow(updated);
  editing.value = null;
  notice.value = message;
}

// Alguien siguió apuntando mientras se corregía: se cargan las cifras al día y se vuelve a empezar la corrección.
async function refreshCorrection() {
  const id = editing.value?.matchId;
  await run();
  const fresh = attendance.value?.matches.find((m) => m.matchId === id);
  if (fresh) openCorrection(fresh);
}

// --- Partidos propios (amistosos, copa, torneos...): los que no trae la liga se añaden, cambian y borran aquí ---
const ownOpen = ref(false);
const ownMatch = ref<MatchAttendanceDto | null>(null);
function openOwn(m: MatchAttendanceDto | null) {
  ownMatch.value = m;
  ownOpen.value = true;
  notice.value = null;
  actionError.value = null;
}
async function ownSaved(row: MatchAttendanceDto) {
  const added = ownMatch.value === null;
  ownOpen.value = false;
  // Un partido de otro equipo: la página pasa a ese equipo para enseñarlo.
  if (teamId.value && teamId.value !== row.teamId) chooseTeam(row.teamId);
  await run();
  const listed = homeMatches.value.find((m) => m.matchId === row.matchId);
  if (listed) pick(listed.matchId, true);
  notice.value = `${fixture(row)}: ${added ? 'partido añadido a la taquilla' : 'cambios guardados'}.${listed ? '' : ' Es de otra temporada: elígela para verlo aquí.'}`;
}
async function ownRemoved(name: string) {
  ownOpen.value = false;
  await run();
  notice.value = `${name}: partido borrado, con su taquilla.`;
}

// --- Exportar: el equipo y, en una tabla, los partidos con taquilla apuntada; el archivo (Excel o CSV) lo arma la API ---
const exportOpen = ref(false);
const allRecorded = computed(() => allMatches.value.filter((m) => m.recorded));
</script>

<template>
  <div>
    <PageHeader title="Taquilla" subtitle="Los partidos en casa de cada equipo del club.">
      <template #title-badge>
        <InfoTip label="Cómo funciona la taquilla" :width="360">
          Cada equipo que cubre la licencia del club tiene su taquilla: elígelo arriba (con varios, también puedes ver todo
          el club a la vez). Los partidos en casa de su liga salen solos; los amistosos, los de copa o los torneos se añaden
          con «Añadir partido». El día del partido se inicia la recaudación y se apunta desde el móvil a cada persona que
          entra, también desde otras puertas con su enlace; si no, se apunta a mano después. «Exportar» descarga lo apuntado
          en Excel o CSV. Solo la ve la cuenta del club.
        </InfoTip>
      </template>
      <template v-if="auth.isClub && attendance" #actions>
        <button type="button" class="btn-secondary" title="Un amistoso, uno de copa, un torneo... que no trae la liga, para llevar su taquilla" @click="openOwn(null)">
          <Icon icon="plus" class="mr-1.5 h-3.5 w-3.5" />Añadir partido
        </button>
        <button type="button" class="btn-secondary" :disabled="allRecorded.length === 0" :title="allRecorded.length === 0 ? 'Todavía no hay taquilla apuntada' : 'Elige en una tabla los partidos y descárgalos en Excel o CSV'" @click="exportOpen = true">
          <Icon icon="download" class="mr-1.5 h-3.5 w-3.5" />Exportar
        </button>
      </template>
    </PageHeader>

    <Alert v-if="!auth.isClub" kind="warning">Solo la cuenta del club lleva la taquilla de sus partidos.</Alert>

    <template v-else>
      <Alert v-if="needsLicense" kind="warning" class="mb-4">
        {{ error }}
        <RouterLink :to="{ name: 'licenses' }" class="mt-2 block font-medium underline">Renovar la licencia del club</RouterLink>
      </Alert>
      <Alert v-else-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <Alert v-if="actionError" kind="error" class="mb-4">{{ actionError }}</Alert>
      <Alert v-if="notice" kind="success" class="mb-4">{{ notice }}</Alert>
      <LoadingState v-if="loading && !attendance" label="Cargando la taquilla" shape="page" />

      <template v-else-if="attendance">
        <!-- El equipo con el que se trabaja y cómo va su taquilla. En estrecho, las cifras pasan debajo a todo el ancho. -->
        <TeamBoxOfficeCard v-if="teams.length" :team-choices="teamChoices" :team-id="teamId || null" :team-box="teamBox" @choose="chooseTeam" />

        <div v-if="homeMatches.length === 0" class="card mb-4 text-sm text-slate-600">
          <p v-if="selectedTeam && !selectedTeam.competitionName">
            {{ selectedTeam.teamName }} no juega ninguna liga esta temporada: sus amistosos, partidos de copa o torneos se
            añaden a mano y su taquilla va igual.
          </p>
          <p v-else>
            {{ selectedTeam ? `${selectedTeam.teamName} no tiene` : 'No hay' }} partidos en casa esta temporada todavía: en
            cuanto la liga publique el calendario, aparecerán aquí. Un amistoso, uno de copa o un torneo se añade a mano y su
            taquilla va igual.
          </p>
          <button type="button" class="btn-primary btn-sm mt-3" @click="openOwn(null)"><Icon icon="plus" class="mr-1.5 h-3 w-3" />Añadir partido</button>
        </div>

        <div v-else class="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <!-- El partido elegido -->
          <SelectedMatchCard
            v-if="selected"
            ref="hero"
            :selected="selected"
            :hero-state="heroState"
            :show-team-names="showTeamNames"
            :currency="currency"
            :reopening="reopening"
            :door-busy="doorBusy"
            :door="door"
            @open-tickets="(mode) => openTickets(selected, mode)"
            @reopen="reopen(selected)"
            @open-door="openDoor(selected)"
            @correct="openCorrection(selected)"
            @edit-own="openOwn(selected)"
          />

          <!-- Elegir otro partido en el calendario -->
          <section class="card">
            <h2 class="mb-2 font-semibold text-slate-900">Partidos en casa</h2>
            <HomeMatchCalendar :matches="homeMatches" :selected-id="selected?.matchId ?? null" :show-team-names="showTeamNames" @select="pick($event)" />
          </section>
        </div>

        <!-- Resumen: lo que va de temporada o, con un partido elegido, solo ese partido -->
        <AttendanceSummary
          v-model:summary-view="summaryView"
          :picked="picked"
          :show-team-names="showTeamNames"
          :season-label="attendance.seasonLabel"
          :selected-team="selectedTeam"
          :summary-cards="summaryCards"
          :summary-options="summaryOptions"
          @unpick="unpick"
        />

        <PlayedMatchesTable
          :rows="rows"
          :picked-id="pickedId"
          :show-team-names="showTeamNames"
          :season="season"
          :season-summary="seasonSummary"
          :currency="currency"
          @pick="(matchId) => pick(matchId, true)"
          @correct="openCorrection"
        />
      </template>
    </template>

    <TicketTypesModal
      :open="ticketsMode !== null"
      :title="ticketsMode === 'start' ? 'Iniciar la recaudación' : 'Preparar las entradas'"
      :confirm-label="ticketsMode === 'start' ? 'Iniciar la recaudación' : 'Guardar'"
      :intro="ticketsMatch ? `${fixture(ticketsMatch)}. ${ticketsMode === 'start' ? 'Los tipos de entrada que se venden en la puerta y su precio: luego se pueden cambiar.' : 'Quedan listos para el día del partido, también para quien cobre con el enlace de la puerta.'}` : null"
      :initial="ticketsInitial"
      :locked-ids="ticketsLocked"
      :currency="currency"
      :busy="ticketsBusy"
      :error="ticketsError"
      @close="ticketsMode = null"
      @confirm="confirmTickets"
    />

    <OwnMatchModal :open="ownOpen" :match="ownMatch" :teams="teams" :team-id="teamId" @close="ownOpen = false" @saved="ownSaved" @removed="ownRemoved" />

    <ExportAttendanceModal
      :open="exportOpen"
      :matches="allRecorded"
      :teams="teams"
      :team-id="teamId || null"
      :season-label="attendance?.seasonLabel ?? null"
      :preferred-id="picked?.matchId ?? null"
      :currency="currency"
      @close="exportOpen = false"
    />

    <DoorLinkModal
      :open="doorMatch !== null && door !== null"
      :fixture="doorMatch ? fixture(doorMatch) : ''"
      :door-token="door?.doorToken ?? null"
      :last-day="door?.doorLinkLastDay ?? null"
      :has-ticket-types="(door?.tickets.length ?? 0) > 0"
      :busy="doorBusy"
      :error="doorError"
      @close="closeDoor"
      @create="changeDoor('create')"
      @remove="changeDoor('remove')"
      @prepare="prepareFromDoor"
    />

    <AttendanceFormModal
      :editing="editing"
      :last-tickets="attendance?.lastTickets ?? []"
      :currency="currency"
      @close="editing = null"
      @changed="corrected"
      @reload="refreshCorrection"
    />
  </div>
</template>
