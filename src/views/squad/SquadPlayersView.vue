<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AddSquadPlayerModal from '@/components/squads/AddSquadPlayerModal.vue';
import Alert from '@/components/ui/Alert.vue';
import ResponsiveTabs from '@/components/ui/ResponsiveTabs.vue';
import InjuryPanel from '@/components/squads/InjuryPanel.vue';
import SquadSeasonTable from '@/components/squads/SquadSeasonTable.vue';
import { useSquad } from '@/composables/useSquad';
import { useSquadSync } from '@/composables/useSquadSync';
import { useAuthStore } from '@/stores/auth';
import type { SquadPlayerDto } from '@/types/api';
import { useViewer } from '@/composables/useViewer';
import { useSort } from '@/composables/useSort';
import { groupByPosition, useGroupByPosition } from '@/composables/usePositionGrouping';
import PlayersWithoutPosition from './players/PlayersWithoutPosition.vue';
import SquadManagementCard from './players/SquadManagementCard.vue';
import SquadRosterCard from './players/SquadRosterCard.vue';
import SquadStaffCard from './players/SquadStaffCard.vue';
import { isLeft, playerSortGetters, playersTabOf, playersTabsOf, type PlayersSortKey, type PlayersTab } from './players/squadPlayers';
import { useSquadDiscipline } from './players/useSquadDiscipline';
import { useSquadPlayerActions } from './players/useSquadPlayerActions';
import { useTrialPlayers } from './players/useTrialPlayers';

/**
 * «Plantilla»: la temporada de cada jugador y, en «Fichas», las fichas con sus invitaciones, los lesionados y el cuerpo
 * técnico; arriba, para el cuerpo técnico, la gestión de la plantilla y los jugadores sin posición. Las piezas van en
 * `players/`, con lo que se guarda (`useSquadPlayerActions`), las sanciones (`useSquadDiscipline`) y los que están a
 * prueba (`useTrialPlayers`).
 */
const { squadId, detail, refresh, playersTab } = useSquad();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const busy = ref(false);

// Lo que cambia en las fichas (posición, baja, alta, reincorporación) o en las lesiones sale enseguida en la tabla de la
// temporada, en los lesionados y en las sanciones; lo que cambia otro, a los 15 s como mucho, sin recargar.
const { revision, injuriesRevision, changed, notify } = useSquadSync({ squadId, detail, refresh, paused: busy });

const canManage = computed(() => detail.value?.canManage ?? false);
const canInvitePlayers = computed(() => detail.value?.canInvitePlayers ?? false);
// Los de baja llegan aparte (leftPlayers): aquí se ven en su grupo; en el resto de la app ya no entran en nada nuevo.
const players = computed(() => [...(detail.value?.players ?? []), ...(detail.value?.leftPlayers ?? [])]);
const active = computed(() => players.value.filter((p) => p.status === 'Active'));
// Las lesiones solo llegan al cuerpo técnico, a los jugadores vinculados y al administrador (que solo mira).
const { isAdmin } = useViewer();
// El club consulta las lesiones de su plantilla, como su cuerpo técnico, pero no las registra.
const seesInjuries = computed(() => canManage.value || (detail.value?.canSupervise ?? false) || myEntryId.value !== null || isAdmin.value);
// Los de baja siguen en la lista, en su último grupo «De baja»: ya no se convocan, alinean ni citan.
const left = computed(() => players.value.filter((p) => p.status !== 'Active'));
const myEntryId = computed(() => (auth.playerSquad?.squadId === squadId.value ? auth.playerSquad.squadPlayerId : null));

// Dos subpestañas, «Temporada» y «Fichas», en la dirección (?tab=fichas) para volver a ellas.
const playersTabs = computed(() => playersTabsOf(canManage.value || canInvitePlayers.value));
const tab = computed<PlayersTab>(() => playersTabOf(route.query, route.hash));
const selectTab = (key: PlayersTab) =>
  void router.replace({ query: { ...route.query, tab: key === 'temporada' ? undefined : key }, hash: '' });
watch(tab, (key) => (playersTab.value = key === 'temporada' ? undefined : key), { immediate: true });

const { playerDiscipline, staffDiscipline, playerCycles } = useSquadDiscipline(squadId, revision);

// El orden y la agrupación de las fichas, aquí para que sigan al volver de «Temporada».
const { sorted, sortBy, state } = useSort<SquadPlayerDto, PlayersSortKey>(players, playerSortGetters, 'name', { desc: false, ascendingFirst: ['name', 'position'] });
const grouped = useGroupByPosition('squad-players');
const groups = computed(() => groupByPosition(sorted.value, (p) => p.position, grouped.value, undefined, isLeft));

const {
  error,
  notice,
  showNotice,
  showError,
  generateCode,
  setVisibility,
  saveCallUpSize,
  onFederationImported,
  setPosition,
  editingId,
  edit,
  startEdit,
  saveEdit,
  remove,
  reinstate,
} = useSquadPlayerActions({ squadId, detail, busy, changed, notify });

// «Añadir jugador» abre su ventana: a mano o para uno de los que están a prueba, que pasa con su historial.
const addOpen = ref(false);
const { trials, waitingTrials } = useTrialPlayers(squadId, canManage, revision);

async function onAdded() {
  await changed();
}

// La federación no publica la posición de todos: hasta que el club se la pone, salen arriba con su selector.
const withoutPosition = computed(() => active.value.filter((p) => p.position === null));
</script>

<template>
  <template v-if="detail">
    <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
    <Alert v-if="notice" kind="success" class="mb-4">{{ notice }}</Alert>

    <!-- Gestión (solo cuerpo técnico) -->
    <SquadManagementCard
      v-if="canManage"
      :squad-id="squadId"
      :visibility="detail.summary.visibility"
      :saved-call-up-size="detail.callUpSize ?? null"
      :busy="busy"
      @set-visibility="setVisibility"
      @save-call-up-size="saveCallUpSize"
      @imported="onFederationImported"
      @notice="showNotice"
      @error="showError"
    />

    <PlayersWithoutPosition v-if="canManage && withoutPosition.length > 0" :players="withoutPosition" :busy="busy" @set-position="setPosition" />

    <ResponsiveTabs
      :items="playersTabs"
      :model-value="tab"
      label="Vista de la plantilla"
      variant="pills"
      class="mb-6"
      @update:model-value="(key) => selectTab(key as PlayersTab)"
    />

    <Transition name="tab" mode="out-in">
      <SquadSeasonTable
        v-if="tab === 'temporada'"
        key="temporada"
        :squad-id="squadId"
        :highlight-id="myEntryId"
        :discipline="playerDiscipline"
        :cycles="playerCycles"
        :revision="revision"
      />

      <div v-else key="fichas">
        <Alert v-if="canInvitePlayers" kind="info" class="mb-6">
          Genera el código personal junto al nombre de cada jugador y entrégaselo solo a él. Con ese código se da de alta sin escribir
          nada más: la cuenta se crea con el nombre de su ficha y el código queda invalidado al utilizarse.
        </Alert>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <!-- Jugadores -->
          <SquadRosterCard
            v-model:grouped="grouped"
            v-model:editing-id="editingId"
            v-model:edit-name="edit.fullName"
            v-model:edit-position="edit.position"
            :squad-id="squadId"
            :players="players"
            :groups="groups"
            :sort-state="state"
            :active-count="active.length"
            :left-count="left.length"
            :can-manage="canManage"
            :can-invite-players="canInvitePlayers"
            :my-entry-id="myEntryId"
            :busy="busy"
            :waiting-trials="waitingTrials"
            @add="addOpen = true"
            @sort="sortBy"
            @start-edit="startEdit"
            @save-edit="saveEdit"
            @generate-code="generateCode"
            @remove="remove"
            @reinstate="reinstate"
          />

          <div class="space-y-6 self-start">
          <InjuryPanel
            v-if="seesInjuries"
            :squad-id="squadId"
            :players="detail.players"
            :can-manage="canManage"
            :revision="injuriesRevision"
            @changed="changed('injuries')"
          />

          <!-- Cuerpo técnico -->
          <SquadStaffCard :staff="detail.staff" :staff-discipline="staffDiscipline" :can-manage="canManage" />
          </div>
        </div>
      </div>
    </Transition>

    <AddSquadPlayerModal v-if="canManage" :open="addOpen" :squad-id="squadId" :trials="trials" @close="addOpen = false" @added="onAdded" />
  </template>
</template>
