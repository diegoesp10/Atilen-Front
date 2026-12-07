<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import Modal from '@/components/ui/Modal.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { Position, SquadDetailDto } from '@/types/api';
import type { FederationNewPlayerDto, FederationRosterChoice, FederationRosterPreviewDto } from '@/types/federations';
import { positionOptions } from '@/utils/format';

// Las fichas de la federación que no están en la plantilla: el cuerpo técnico elige cuáles entran y con qué posición (la
// federación no la publica; se propone la de su ficha publicada si la hay). Las dudosas (puede ser alguien que ya está o
// la federación solo da el nombre de pila) salen sin marcar.
const props = defineProps<{ open: boolean; squadId: string; preview: FederationRosterPreviewDto | null }>();
const emit = defineEmits<{ close: []; imported: [detail: SquadDetailDto, added: number] }>();

interface Row {
  player: FederationNewPlayerDto;
  chosen: boolean;
  position: Position | null;
}

const rows = ref<Row[]>([]);
const busy = ref(false);
const error = ref<string | null>(null);

const doubtful = (player: FederationNewPlayerDto) => player.possibleMatch !== null || player.givenNameOnly;

watch(
  () => [props.open, props.preview] as const,
  ([open, preview]) => {
    if (!open || !preview) return;
    rows.value = preview.new.map((player) => ({ player, chosen: !doubtful(player), position: player.suggestedPosition }));
    error.value = null;
  },
  { immediate: true },
);

const chosen = computed(() => rows.value.filter((r) => r.chosen));
const allChosen = computed(() => rows.value.length > 0 && chosen.value.length === rows.value.length);
const missingPosition = computed(() => chosen.value.filter((r) => r.position === null).length);

function toggleAll() {
  const value = !allChosen.value;
  for (const row of rows.value) row.chosen = value;
}

const blocked = computed(() => {
  if (busy.value) return 'Espera a que termine lo que se está guardando';
  if (chosen.value.length === 0) return 'Marca las fichas que quieres añadir';
  if (missingPosition.value > 0) return missingPosition.value === 1 ? 'Falta la posición de una ficha' : `Falta la posición de ${missingPosition.value} fichas`;
  return undefined;
});

async function submit() {
  if (blocked.value) return;
  const players: FederationRosterChoice[] = chosen.value.map((r) => ({ fullName: r.player.fullName, position: r.position! }));
  busy.value = true;
  error.value = null;
  try {
    const detail = await api.squads.importFederationRoster(props.squadId, players);
    emit('imported', detail, players.length);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Modal :open="open" :title="preview ? `Fichas de la federación de ${preview.communityName}` : 'Fichas de la federación'" size="lg" @close="emit('close')">
    <template v-if="preview">
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>

      <div class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <p>
          Publica {{ preview.published }} {{ preview.published === 1 ? 'ficha' : 'fichas' }} para tu equipo:
          {{ preview.alreadyIn }} {{ preview.alreadyIn === 1 ? 'ya está' : 'ya están' }} en la plantilla.
        </p>
        <InfoTip label="Cómo se comparan las fichas">
          Una ficha ya está en la plantilla si es la misma persona aunque se escriba distinto: sin tildes, con un solo apellido, con
          el nombre abreviado o con su nombre de siempre. Nadie tiene dos fichas: quien está dado de baja se reincorpora, no se
          añade otra vez. La federación no publica la posición: se propone la de su ficha publicada en la liga, si la hay, y si no
          la eliges tú. Tampoco hay dorsal fijo: el de cada partido sale del acta.
        </InfoTip>
      </div>

      <section v-if="rows.length > 0" class="mt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Fichas nuevas · {{ rows.length }}</h3>
          <button v-if="rows.length > 1" type="button" class="btn-ghost btn-sm px-2" :disabled="busy" @click="toggleAll">
            {{ allChosen ? 'Desmarcar todas' : 'Marcar todas' }}
          </button>
        </div>
        <ul class="mt-2 divide-y divide-line rounded-lg border border-line">
          <li v-for="row in rows" :key="row.player.fullName" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2 text-sm">
            <!-- El nombre no baja de 10rem: si no cabe con el selector al lado, el selector pasa debajo (nunca se parte el nombre). -->
            <label class="flex min-w-40 flex-1 cursor-pointer items-start gap-2.5">
              <input v-model="row.chosen" type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" :disabled="busy" />
              <span class="min-w-0">
                <span class="block break-words font-medium text-slate-900">{{ row.player.fullName }}</span>
                <span v-if="row.player.possibleMatch" class="block text-xs text-warning">
                  ¿Es {{ row.player.possibleMatch }}? Si es la misma persona, no la añadas: corrige el nombre de su ficha.
                </span>
                <span v-else-if="row.player.givenNameOnly" class="block text-xs text-warning">
                  La federación solo publica su nombre de pila: añádela si no está ya en la plantilla.
                </span>
              </span>
            </label>
            <SearchSelect
              class="w-full sm:w-48"
              size="sm"
              :aria-label="`Posición de ${row.player.fullName}`"
              placeholder="Elige su posición"
              :model-value="row.position"
              :options="positionOptions"
              :disabled="busy || !row.chosen"
              @update:model-value="row.position = ($event as Position | null)"
            />
          </li>
        </ul>
      </section>

      <section v-if="preview.unclear.length > 0" class="mt-5">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Por aclarar · {{ preview.unclear.length }}</h3>
        <p class="mt-1 text-xs text-slate-500">
          Encajan con una ficha de la plantilla que también podría ser otra persona: corrige el nombre de esa ficha y vuelve a mirarlo.
        </p>
        <ul class="mt-2 space-y-1 text-sm">
          <li v-for="u in preview.unclear" :key="u.fullName" class="break-words">
            <span class="font-medium text-slate-900">{{ u.fullName }}</span>
            <span class="text-slate-500"> — ¿{{ u.squadPlayerName }}?</span>
          </li>
        </ul>
      </section>

      <section v-if="preview.left.length > 0" class="mt-5">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">De baja · {{ preview.left.length }}</h3>
        <p class="mt-1 text-xs text-slate-500">Siguen con ficha en la federación: si vuelven, reincorpóralos desde «De baja», con su historial.</p>
        <p class="mt-2 text-sm text-slate-700">{{ preview.left.map((p) => p.fullName).join(' · ') }}</p>
      </section>
    </template>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <p v-if="blocked && !busy && rows.length > 0" class="mr-auto text-xs text-slate-500">{{ blocked }}</p>
        <button type="button" class="btn-ghost" @click="emit('close')">{{ rows.length > 0 ? 'Cancelar' : 'Cerrar' }}</button>
        <button v-if="rows.length > 0" type="button" class="btn-primary" v-busy="busy" :disabled="!!blocked" :title="blocked" @click="submit">
          {{ chosen.length === 1 ? 'Añadir 1 ficha' : `Añadir ${chosen.length} fichas` }}
        </button>
      </div>
    </template>
  </Modal>
</template>
