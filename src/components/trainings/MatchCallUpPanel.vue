<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import { api } from '@/api';
import CallUpReviewModal from '@/components/trainings/CallUpReviewModal.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import GroupByPositionToggle from '@/components/ui/GroupByPositionToggle.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { closedCallUpState, daysToGo } from '@/components/trainings/callUpState';
import { useAsync } from '@/composables/useAsync';
import { useLivePoll } from '@/composables/useLivePoll';
import { markCallUpsSeen } from '@/composables/useCallUpSeen';
import type { Position } from '@/types/api';
import CallUpActions from './call-up/CallUpActions.vue';
import CallUpGroupList from './call-up/CallUpGroupList.vue';
import CallUpMeetCard from './call-up/CallUpMeetCard.vue';
import CallUpSizeCard from './call-up/CallUpSizeCard.vue';
import CallUpTallies from './call-up/CallUpTallies.vue';
import CallUpWarnings from './call-up/CallUpWarnings.vue';
import LeagueRulesCard from './call-up/LeagueRulesCard.vue';
import MyCallUpCard from './call-up/MyCallUpCard.vue';
import PositionCounters from './call-up/PositionCounters.vue';
import SizeAskModal from './call-up/SizeAskModal.vue';
import { closedCallUpText, squadWarnings } from './call-up/callUp';
import { useCallUpActions } from './call-up/useCallUpActions';
import { useCallUpDraft } from './call-up/useCallUpDraft';
import { useCallUpGrounds } from './call-up/useCallUpGrounds';
import { useCallUpReview } from './call-up/useCallUpReview';
import { useCallUpRoster } from './call-up/useCallUpRoster';
import { useCallUpSelection } from './call-up/useCallUpSelection';

/**
 * La convocatoria de un partido, en su pestaña de la página del partido (el partido, la fecha, el campo y la previa ya
 * los da la página): el cuerpo técnico elige quién va (por posición, viendo cuántos lleva de cada una), pone la cita
 * (día, hora y un campo de la liga con su mapa, o un sitio alternativo escrito a mano), la repasa y la envía (se avisa a
 * toda la plantilla, al que va y al que no); cada jugador la firma desde aquí o desde «Agenda › Mis convocatorias». Como en un
 * chat, el cuerpo técnico ve un check cuando le ha llegado y el doble check verde cuando el jugador la ha abierto; la
 * firma va aparte. No hay «no puedo» para los partidos: lo que cambie se habla con el cuerpo técnico. Se pone al día
 * sola mientras la pestaña está abierta: quien la tenga delante ve al momento quién firma o la abre, sin recargar.
 * Enviada, la lista queda fija y el cuerpo técnico la filtra (quién la ha visto, quién ha respondido, a quién le falta
 * firmar); para cambiarla, «Modificar la convocatoria». Las piezas están en call-up/: las reglas puras (callUp.ts), el
 * borrador, la selección, la lista, el repaso, los campos y las acciones (use*.ts) y las tarjetas de la pantalla.
 */
const props = defineProps<{ squadId: string; matchId: string }>();
const emit = defineEmits<{ sent: [sent: boolean] }>();

// La plantilla (la página del partido se vuelve a montar con cada plantilla): la foto y la posición de cada jugador, y
// el equipo, para el rival del repaso.
const { data: detail, loading: detailLoading, error: detailError } = useAsync(() => api.squads.get(props.squadId), { revalidate: true });

const { data, loading, error, run } = useAsync(() => api.trainings.callUp(props.squadId, props.matchId));
// Sube con cada acción propia (guardar, enviar, firmar, cambiar de partido): una recarga en segundo plano que llegue
// después no la pisa.
let actions = 0;
watch(() => props.matchId, () => {
  actions++;
  void run();
});

const teamId = computed(() => detail.value?.summary.teamId ?? '');
const players = computed(() => detail.value?.players ?? []);
const photos = computed<Record<string, string | null>>(() => Object.fromEntries(players.value.map((p) => [p.id, p.photoUrl])));
const positionOf = computed<Record<string, Position | null>>(() => Object.fromEntries(players.value.map((p) => [p.id, p.position])));

const canEdit = computed(() => (data.value?.canEdit ?? false) && !(data.value?.closed ?? false));
// Enviada, la lista queda fija: mirando quién ha firmado nadie cambia a un jugador sin querer. «Modificar la convocatoria»
// la abre a propósito y, al guardar, se repasa quién entra y quién sale.
const editing = ref(false);
const locked = computed(() => canEdit.value && data.value?.status === 'Published' && !editing.value);
const editable = computed(() => canEdit.value && !locked.value);

// Enviada (también con el partido ya empezado): la lista vale y cada jugador sabe si va.
const sent = computed(() => data.value?.status === 'Published');
// Con el partido empezado la convocatoria queda como estaba: se ve atenuada y sin nada que tocar. Si no se llegó a enviar,
// no hay lista que enseñar, solo por qué ya no se puede hacer.
const closedState = computed(() => (data.value?.closed ? closedCallUpState(data.value.match) : null));
const closedEmpty = computed(() => !!data.value?.closed && !sent.value);
const closedText = computed(() => closedCallUpText(data.value));
// Antes del partido, a quien no la prepara (jugadores y quien solo mira) y sin nada enviado: tampoco hay lista.
const nothingYet = computed(() => !!data.value && !data.value.closed && !data.value.id && !canEdit.value);
// El próximo partido con la convocatoria sin enviar: quien la prepara tiene el aviso arriba del todo.
const due = computed(() => canEdit.value && !!data.value?.isNext && !sent.value);
// La página del partido avisa de la convocatoria pendiente fuera de esta pestaña: en cuanto se envía, deja de hacerlo.
watch(sent, (value) => emit('sent', value));

const { grounds, groundList } = useCallUpGrounds(() => props.squadId, canEdit, data);

const draft = useCallUpDraft(data, editable);
const {
  called, meet, size, sizeAskOpen, sizeDraft, openSizeAsk, confirmSize, take, savedCalled, shownCalled, meetChanged, dirty, over, missing, full, fullTitle,
  meetAtIso, writtenPlace, writtenNotes,
} = draft;

const { busy, actionError, reviewOpen, draftBlocked, sendBlocked, unseen, save, startEditing, stopEditing, resend, respond } = useCallUpActions({
  squadId: () => props.squadId,
  matchId: () => props.matchId,
  data,
  run,
  editing,
  draft,
  touch: () => {
    actions++;
  },
});

// La recarga en segundo plano solo pone al día lo que se ve: lo que el cuerpo técnico tiene a medias no se pisa.
let background: { keepDraft: boolean } | null = null;
watch(data, (dto) => {
  if (!dto) return;
  const quiet = background;
  background = null;
  if (!quiet) take(dto);
  else if (!quiet.keepDraft) take(dto, false);
  // Quien la abre es el jugador: doble check para el cuerpo técnico.
  if (dto.id && dto.status === 'Published' && dto.mine) markCallUpsSeen([{ callUpId: dto.id, closed: dto.closed, mine: dto.mine }]);
}, { immediate: true });

// En directo: cada pocos segundos se pregunta solo por la huella de la convocatoria y, si ha cambiado (alguien firma o la
// abre, el cuerpo técnico cambia a quién lleva o la cita, empieza el partido), se vuelve a pedir entera, sin barra de
// carga. Con la pestaña del navegador oculta no se pregunta; al volver a ella, en el momento. Solo corre con este panel
// montado, es decir, con la pestaña «Convocatoria» abierta.
const LIVE_EVERY_MS = 15_000;
const live = computed(() => !!data.value && !data.value.closed && busy.value === null);
useLivePoll(async () => {
  const current = data.value;
  if (!current) return;
  const started = actions;
  const { stamp } = await api.trainings.callUpStamp(props.squadId, props.matchId);
  if (stamp === current.stamp || started !== actions) return;
  const keepDraft = editable.value && dirty.value;
  const fresh = await api.trainings.callUp(props.squadId, props.matchId, true);
  if (started !== actions || data.value !== current) return;
  background = { keepDraft };
  data.value = fresh;
}, LIVE_EVERY_MS, live);

const { sorted, groupByPosition, filter, showsFilter, activeFilter, filterEmpty, filterChoices, byPosition, groups } = useCallUpRoster({ data, editable, shownCalled, positionOf });
watch(() => props.matchId, () => {
  editing.value = false;
  filter.value = 'all';
});

// Convocados en lo enviado que no pueden ir, sancionados y apercibidos: los avisos de la lista y de las sanciones.
const warnings = computed(() => squadWarnings(data.value));
const { toggle, allBlocked, groupBlocked, selectAll, selectGroup } = useCallUpSelection({ data, called, size, full, sorted });
const { reviewGroups, reviewNotCalled, reviewChanges, chosenGround } = useCallUpReview({
  data, photos, byPosition, sorted, called, savedCalled, meetChanged, meet, groundList,
});
</script>

<template>
  <LoadingState v-if="(loading && !data) || (detailLoading && !detail)" label="Cargando la convocatoria" shape="list" />
  <Alert v-else-if="error || detailError" kind="error">{{ error || detailError }}</Alert>

  <template v-else-if="data">
    <!-- Cómo está la convocatoria: el partido, su fecha y su campo ya están en la cabecera de la página -->
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <template v-if="closedState">
        <Badge tone="slate"><Icon icon="lock" class="mr-1 h-2.5 w-2.5" />Cerrada · {{ closedState.label }}</Badge>
        <Badge v-if="sent" tone="green">Enviada</Badge>
      </template>
      <template v-else>
        <Badge v-if="sent" tone="green">Enviada</Badge>
        <Badge v-else-if="data.id" tone="amber">Borrador</Badge>
        <Badge v-else tone="slate">{{ data.canEdit ? 'Sin preparar' : 'Sin enviar' }}</Badge>
        <Badge v-if="data.isNext" :tone="due ? 'amber' : 'blue'">Próximo partido</Badge>
      </template>
      <Badge v-if="editing && canEdit" tone="amber">Modificándola</Badge>
    </div>

    <Alert v-if="actionError" kind="error" class="mb-4">{{ actionError }}</Alert>

    <!-- El próximo partido, sin la convocatoria enviada: hay que hacerla -->
    <Alert v-if="due" kind="warning" class="mb-4">
      <p class="flex items-start gap-2">
        <Icon icon="triangle-exclamation" class="mt-1 h-3.5 w-3.5 shrink-0" />
        <span>
          <strong>Es el próximo partido del equipo</strong> y se juega {{ daysToGo(data.match.kickoffAt) }}:
          <template v-if="data.id">la convocatoria está en borrador y los jugadores no la ven hasta que la envíes.</template>
          <template v-else>la convocatoria está sin hacer.</template>
          Elige a quién llevas, pon la cita y envíala para que cada uno la firme.
        </span>
      </p>
    </Alert>

    <!-- Partido empezado con la convocatoria enviada: se queda como está -->
    <p v-if="closedState && sent" class="mb-4 flex items-start gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-slate-600">
      <Icon icon="lock" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span>{{ closedState.reason }}: la convocatoria queda como se envió y ya no se cambia ni se firma.</span>
    </p>

    <!-- Partido empezado sin convocatoria enviada: ya no hay nada que hacer -->
    <EmptyState v-if="closedEmpty && closedState" class="card" icon="lock" title="Convocatoria cerrada" title-tag="h3">
      {{ closedState.reason }}. {{ closedText }}
      <p v-if="data.canEdit && !data.id && data.match.status === 'Played'" class="mt-2 text-xs text-slate-500">
        El acta interna de este partido sale con toda la plantilla: márcale a cada uno si jugó.
      </p>
    </EmptyState>

    <template v-else>
      <MyCallUpCard v-if="data.mine" :call-up="data" :mine="data.mine" :sent="sent" :responding="busy === 'respond'" :busy="busy !== null" @respond="respond" />
      <p v-else-if="nothingYet" class="card text-sm text-slate-500">El cuerpo técnico todavía no ha enviado la convocatoria de este partido.</p>

      <div v-if="!nothingYet" class="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <!-- Jugadores -->
        <section class="min-w-0">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">Plantilla <span class="font-normal normal-case text-slate-400">· {{ shownCalled.size }}<template v-if="editable && size !== null"> de {{ size }}</template> convocados</span></h3>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <GroupByPositionToggle v-model="groupByPosition" />
              <template v-if="editable">
                <button type="button" class="btn-ghost btn-sm px-2" :disabled="!!allBlocked" :title="allBlocked" @click="selectAll(true)">Todos</button>
                <button type="button" class="btn-ghost btn-sm px-2" @click="selectAll(false)">Ninguno</button>
              </template>
            </div>
          </div>

          <CallUpWarnings :can-edit="canEdit" :locked="locked" :called-suspended="warnings.calledSuspended" :called-injured="warnings.calledInjured" :warned="warnings.warned" />

          <PositionCounters v-if="data.id || canEdit" :groups="byPosition" :closed="data.closed" />

          <!-- Vista rápida del cuerpo técnico -->
          <ChoiceToggle v-if="showsFilter" v-model="filter" class="mb-3" :options="filterChoices" label="Filtrar la lista" size="xs" min-item="7rem" />

          <EmptyState v-if="groups.length === 0" compact>
            {{ filterEmpty }}. <button type="button" class="font-medium text-accent-400 hover:underline" @click="filter = 'all'">Ver a todos</button>
          </EmptyState>
          <CallUpGroupList
            v-else
            :call-up="data"
            :groups="groups"
            :counting="activeFilter === 'all'"
            :editable="editable"
            :called="called"
            :shown-called="shownCalled"
            :full="full"
            :full-title="fullTitle"
            :group-blocked="groupBlocked"
            :photos="photos"
            :position-of="positionOf"
            :show-position="!groupByPosition"
            @toggle="toggle"
            @select-group="selectGroup"
          />
        </section>

        <!-- Cita y acciones -->
        <aside class="min-w-0 space-y-4">
          <CallUpSizeCard
            v-if="editable"
            :squad-id="squadId"
            :size-fixed="!!data.sizeFixed"
            :called-count="called.size"
            :size="size"
            :over="over"
            :missing="missing"
            :busy="busy !== null"
            @ask="openSizeAsk"
          />

          <CallUpMeetCard
            v-model:date="meet.date"
            v-model:time="meet.time"
            v-model:ground-id="meet.groundId"
            v-model:place="meet.place"
            v-model:notes="meet.notes"
            :call-up="data"
            :editable="editable"
            :grounds="grounds"
            :ground-list="groundList"
          />

          <LeagueRulesCard v-if="!data.closed" :suspended-count="warnings.suspendedCount" :warned-count="warnings.warned.length" />

          <CallUpTallies :call-up="data" :can-edit="canEdit" :unseen="unseen" :resending="busy === 'resend'" :busy="busy !== null" @resend="resend" />

          <CallUpActions
            :locked="locked"
            :editable="editable"
            :editing="editing"
            :published="data.status === 'Published'"
            :busy="busy !== null"
            :saving-draft="busy === 'draft'"
            :draft-blocked="draftBlocked"
            :send-blocked="sendBlocked"
            @edit="startEditing"
            @cancel="stopEditing"
            @save-draft="save(false)"
            @review="reviewOpen = true"
          />
        </aside>
      </div>
    </template>

    <CallUpReviewModal
      :open="reviewOpen"
      :busy="busy === 'publish'"
      :update="data.status === 'Published'"
      :match="data.match"
      :team-id="teamId"
      :meet-at="meetAtIso"
      :ground="chosenGround"
      :place="writtenPlace"
      :notes="writtenNotes"
      :groups="reviewGroups"
      :not-called="reviewNotCalled"
      :changes="reviewChanges"
      :size="size"
      @close="reviewOpen = false"
      @confirm="save(true)"
    />

    <SizeAskModal v-model:draft="sizeDraft" :open="sizeAskOpen" :suggested-size="data.suggestedSize" @close="sizeAskOpen = false" @confirm="confirmSize" />
  </template>
</template>
