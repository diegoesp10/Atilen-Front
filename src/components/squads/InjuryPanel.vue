<script setup lang="ts">
import { computed } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import type { InjuryDto, SquadPlayerDto } from '@/types/api';
import InjuryFormModal from '@/components/squads/InjuryFormModal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import ActiveInjuryItem from './injury-panel/ActiveInjuryItem.vue';
import CloseInjuryModal from './injury-panel/CloseInjuryModal.vue';
import InjuryHistoryTable from './injury-panel/InjuryHistoryTable.vue';
import InjuryProposals from './injury-panel/InjuryProposals.vue';
import InjuryTotals from './injury-panel/InjuryTotals.vue';
import SeasonInjuryHistory from './injury-panel/SeasonInjuryHistory.vue';
import { BUSY_TITLE, localDay } from './injury-panel/injuryPanel';
import { useHistoryTable } from './injury-panel/useHistoryTable';
import { useInjuryActions } from './injury-panel/useInjuryActions';
import { useInjuryData } from './injury-panel/useInjuryData';
import { useInjuryForm } from './injury-panel/useInjuryForm';

// Control de lesionados de la plantilla: cada lesión abierta con su contador de días de baja (reales, contados desde el
// parte) y lo que falta para la vuelta prevista; el alta con su día, las recaídas, el historial y las pruebas e informes
// de cada una. Opcional para el cuerpo técnico; los jugadores vinculados ven las suyas sin poder tocarlas. Con playerId
// es el historial de un solo jugador (su perfil): todas sus lesiones en el club, también de otras temporadas, con lo que
// tardó de verdad en recuperarse de cada una frente a lo previsto al dar el parte. Las de quien causó baja en la plantilla
// (playerLeft) son historial: se consultan y se pueden borrar, nada más. Lo mismo la que pasó abierta a la temporada
// siguiente (continuedOn): allí sigue, con su parte (continuesInjuryId), y en el perfil sale una sola vez. Arriba, las
// posibles lesiones que cuentan las crónicas de los partidos, para registrarlas con un clic, enlazarlas con la lesión que
// ya tiene abierta o descartarlas. Cada lesión dice dónde fue: el partido o el entrenamiento en que se lesionó.
// revision: en la plantilla, sube cuando cambia algo que no ha hecho este panel (una ficha, una baja, otro miembro del
// cuerpo técnico desde su cuenta): las lesiones y las posibles lesiones se vuelven a pedir sin spinner.
// Las piezas están en injury-panel/: las reglas puras (injuryPanel.ts), los datos, las acciones, el formulario y la tabla
// del historial (use*.ts) y cada parte del panel.
const props = defineProps<{
  squadId: string;
  players: SquadPlayerDto[];
  canManage: boolean;
  playerId?: string | null;
  playerLeft?: boolean;
  revision?: number;
}>();

const photos = computed<Record<string, string | null>>(() => Object.fromEntries(props.players.map((p) => [p.id, p.photoUrl])));
const emit = defineEmits<{ changed: [] }>();

const { loading, loadError, entries, active, history, totals, canOpenDocuments, proposals, visibleProposals, fetchProposals, apply } = useInjuryData(props);
const canRecord = computed(() => props.canManage && !props.playerLeft);
const today = localDay();

const { busy, error, onDocuments, dismissProposal, closing, returnedOn, openClose, closeBlocked, confirmClose, reopen, remove } = useInjuryActions({
  squadId: () => props.squadId,
  today,
  entries,
  proposals,
  fetchProposals,
  apply,
  changed: () => emit('changed'),
});

const { formOpen, formState, formPlayers, injuredPlayerIds, formStartMin, openNew, openEdit, openRelapse, openProposal, linkProposal } = useInjuryForm({
  playerId: () => props.playerId,
  players: () => props.players,
  today,
  entries,
  active,
  error,
});

// Al guardar, la posible lesión de la crónica de ese partido queda registrada con ella (o descartada, si la lesión dice
// ahora que fue en otro sitio): se vuelven a pedir.
function onSaved(list: InjuryDto[]) {
  formOpen.value = false;
  void apply(list);
  void fetchProposals();
  emit('changed');
}

const { teamNames, sortedHistory, sortBy, state, openRow, toggleRow } = useHistoryTable(history);
</script>

<template>
  <section :id="playerId ? undefined : 'lesiones'" class="card scroll-mt-24">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div>
        <template v-if="playerId">
          <h2 class="font-semibold text-slate-900"><Icon icon="user-injured" class="mr-2 h-4 w-4 text-danger" />Lesiones</h2>
          <p class="text-xs text-slate-500">Todas las que ha tenido en el club, también en otras temporadas: del parte al alta, lo previsto y lo real. Las registra el cuerpo técnico.</p>
        </template>
        <template v-else>
          <h2 class="font-semibold text-slate-900"><Icon icon="user-injured" class="mr-2 h-4 w-4 text-danger" />Lesionados</h2>
          <p class="text-xs text-slate-500">Quién está lesionado, por qué, cuántos días de baja lleva desde el parte y cuándo se espera que vuelva.</p>
        </template>
      </div>
      <button v-if="canRecord" v-busy="busy" type="button" class="btn-secondary btn-sm" :disabled="busy || loading" :title="busy || loading ? BUSY_TITLE : undefined" @click="openNew()">
        <Icon icon="plus" class="mr-1.5 h-3 w-3" />Nueva lesión
      </button>
    </div>

    <LoadingState v-if="loading && !loadError" :label="playerId ? 'Cargando sus lesiones' : 'Cargando los lesionados'" shape="lines" class="mb-3" />
    <Alert v-else-if="loadError" kind="error">{{ loadError }}</Alert>
    <Alert v-else-if="error && !formOpen && !closing" kind="error" class="mb-3">{{ error }}</Alert>

    <!-- Posibles lesiones: lo que cuentan las crónicas de los partidos -->
    <InjuryProposals
      v-if="visibleProposals.length > 0"
      :proposals="visibleProposals"
      :entries="entries"
      :player-id="playerId"
      :can-manage="canManage"
      :busy="busy"
      :photos="photos"
      @register="openProposal"
      @link="linkProposal"
      @dismiss="dismissProposal"
    />

    <!-- Resumen del jugador -->
    <InjuryTotals v-if="playerId && totals && totals.injuries > 0" :totals="totals" :player-left="playerLeft" :injured="active.length > 0" />

    <p v-if="!loading && !loadError && playerId && entries.length === 0" class="text-sm text-slate-500">
      No tiene ninguna lesión registrada en el club.<template v-if="canRecord"> Si cae, regístrala aquí y adjunta las pruebas y los informes.</template>
    </p>
    <p v-else-if="!loading && !loadError && !playerId && active.length === 0" class="text-sm text-slate-500">
      No hay nadie lesionado ahora mismo.<template v-if="canManage"> Cuando alguien caiga, regístralo para tenerlo controlado en las convocatorias.</template>
    </p>

    <!-- Lesiones abiertas, con su contador -->
    <ul v-if="active.length > 0" class="divide-y divide-slate-100">
      <ActiveInjuryItem
        v-for="e in active"
        :key="e.injury.id"
        :entry="e"
        :squad-id="squadId"
        :player-id="playerId"
        :photo-url="photos[e.injury.squadPlayerId] ?? null"
        :can-manage="canManage"
        :can-open-documents="canOpenDocuments"
        :busy="busy"
        @close="openClose(e.injury)"
        @edit="openEdit(e.injury)"
        @remove="remove(e.injury)"
        @documents="onDocuments"
      />
    </ul>

    <!-- Perfil: lesiones superadas, ordenables -->
    <InjuryHistoryTable
      v-if="playerId && history.length > 0"
      :rows="sortedHistory"
      :entries="entries"
      :show-team="teamNames.size > 1"
      :state="state"
      :open-row="openRow"
      :can-manage="canManage"
      :can-open-documents="canOpenDocuments"
      :busy="busy"
      @sort="sortBy"
      @toggle="toggleRow"
      @relapse="openRelapse"
      @reopen="reopen"
      @remove="remove"
      @documents="onDocuments"
    />

    <!-- Plantilla: historial de esta temporada -->
    <SeasonInjuryHistory
      v-if="!playerId && history.length > 0"
      :history="history"
      :entries="entries"
      :squad-id="squadId"
      :photos="photos"
      :can-manage="canManage"
      :can-open-documents="canOpenDocuments"
      :busy="busy"
      @relapse="openRelapse"
      @reopen="reopen"
      @remove="remove"
      @documents="onDocuments"
    />

    <!-- Lesión nueva, corrección o recaída, con dónde se lesionó -->
    <InjuryFormModal
      :open="formOpen"
      :squad-id="squadId"
      :mode="formState.mode"
      :target="formState.target"
      :preset="formState.preset"
      :players="formPlayers"
      :injured-player-ids="injuredPlayerIds"
      :start-min="formStartMin"
      @close="formOpen = false"
      @saved="onSaved"
    />

    <!-- Alta -->
    <CloseInjuryModal v-model:returned-on="returnedOn" :closing="closing" :today="today" :error="error" :busy="busy" :blocked="closeBlocked" @close="closing = null" @confirm="confirmClose" />
  </section>
</template>
