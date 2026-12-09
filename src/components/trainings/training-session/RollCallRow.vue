<script setup lang="ts">
import { computed } from 'vue';
import PlayerName from '@/components/players/PlayerName.vue';
import InjuryNote from '@/components/trainings/InjuryNote.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { AttendanceInput, AttendanceStatus, Position, TrainingAttendanceDto } from '@/types/api';
import { attendanceStatusLabels, attendanceStatusTone } from '@/utils/format';
import { answeredAtOf, maybeInjuredHere, positionOptions } from './trainingSession';

// Una línea de la lista: el jugador (o el que viene a prueba), si avisó y si contestó desde la app, su lesión y, para el
// cuerpo técnico, su respuesta y su motivo; si se lesionó en esta sesión, la lesión con «Corregir la lesión»; y, al que
// viene a prueba, «Hacerle ficha» o quitarlo de la sesión.
const props = defineProps<{
  /** La línea del borrador. */
  line: AttendanceInput;
  /** La misma línea tal y como está guardada. */
  saved: TrainingAttendanceDto | undefined;
  /** El día de la sesión, para saber si un parte de ese día pudo ser en ella. */
  sessionDay: string;
  photoUrl: string | null;
  canEdit: boolean;
  canRecordInjuries: boolean;
  statusOptions: ChoiceOption<AttendanceStatus>[];
  /** Hay una acción en marcha. */
  busy: boolean;
  injuryLoading: boolean;
  /** Está abierto el formulario para hacerle ficha. */
  promoting: boolean;
  /** Haciéndole ficha: el botón da vueltas. */
  promoteBusy: boolean;
}>();
const promotePosition = defineModel<Position | null>('promotePosition', { required: true });
const emit = defineEmits<{
  status: [status: AttendanceStatus];
  reason: [reason: string];
  openPromote: [];
  cancelPromote: [];
  promote: [];
  removeTrial: [];
  editInjury: [injuryId: string, here: boolean];
}>();

// Lesionado ese día: no entrena, así que no se le pasa lista.
const injured = computed(() => props.saved?.injured ?? false);
const answeredAt = computed(() => answeredAtOf(props.saved));
// Se lesionó en esta sesión: entrenó hasta entonces y desde ahí está de baja.
const here = computed(() => props.saved?.hereInjury ?? null);
const left = computed(() => props.saved?.left ?? false);
</script>

<template>
  <li class="px-3 py-2 text-sm" :class="line.trialPlayerId ? 'bg-warning-soft/40' : ''">
    <div class="flex flex-wrap items-center gap-2">
      <PlayerName :name="saved?.playerName ?? ''" :photo-url="photoUrl" class="min-w-0 flex-1 basis-40" />
      <Badge v-if="line.trialPlayerId" tone="amber" title="Viene a prueba, sin ficha en la plantilla">A prueba</Badge>
      <Badge v-if="saved?.warned && !injured" tone="amber" title="Avisó antes de la sesión de que no iba">Avisó</Badge>
      <span v-if="answeredAt && !injured" class="inline-flex shrink-0" :title="`Contestó desde la app el ${answeredAt}`" data-test="answered">
        <Icon icon="check-double" class="h-3.5 w-3.5 text-brand-500" />
        <span class="sr-only">Contestó desde la app el {{ answeredAt }}</span>
      </span>
      <template v-if="injured">
        <InjuryNote :injury="saved?.injury ?? null" class="basis-full sm:basis-auto" />
        <button
          v-if="canRecordInjuries && maybeInjuredHere(saved, sessionDay) && !left"
          type="button"
          class="btn-ghost btn-sm px-2 text-brand-500"
          v-busy="injuryLoading"
          :disabled="busy || injuryLoading"
          title="El parte es de este día y no dice dónde se lesionó: si fue en esta sesión, queda enlazada a ella"
          @click="emit('editInjury', saved!.injury!.id, true)"
        ><Icon icon="link" class="mr-1 h-3 w-3" />Fue en esta sesión</button>
      </template>
      <template v-else-if="canEdit">
        <ChoiceToggle
          :model-value="line.status"
          :options="statusOptions"
          :label="`Asistencia de ${saved?.playerName ?? 'este jugador'}`"
          size="xs"
          tone="brand"
          @update:model-value="emit('status', $event)"
        />
        <input
          v-if="line.status === 'WillMiss' || line.status === 'Missed'"
          :value="line.reason ?? ''"
          type="text"
          maxlength="200"
          class="input w-full px-2 py-1 text-xs sm:w-48"
          placeholder="Motivo"
          aria-label="Motivo"
          @input="emit('reason', ($event.target as HTMLInputElement).value)"
        />
        <div v-if="line.trialPlayerId" class="flex items-center gap-1">
          <button v-if="!promoting" type="button" class="btn-ghost btn-sm px-2 text-brand-500" :disabled="busy" @click="emit('openPromote')"><Icon icon="plus" class="mr-1 h-3 w-3" />Hacerle ficha</button>
          <button type="button" class="btn-ghost-danger px-1.5 py-1" :aria-label="`Quitar a ${saved?.playerName} de la sesión`" :disabled="busy" @click="emit('removeTrial')"><Icon icon="xmark" class="h-3 w-3" /></button>
        </div>
      </template>
      <template v-else>
        <Badge :tone="attendanceStatusTone[line.status]">{{ attendanceStatusLabels[line.status] }}</Badge>
        <span v-if="line.reason" class="text-xs text-slate-500">{{ line.reason }}</span>
      </template>
    </div>
    <!-- Se lesionó en esta sesión: entrenó hasta entonces (se le pasa lista) y desde ahí está de baja -->
    <div v-if="here" class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 sm:pl-9">
      <Badge tone="red" title="Se lesionó en esta sesión: entrenó hasta entonces y desde ahí está de baja"><Icon icon="user-injured" class="mr-1 h-2.5 w-2.5" />Se lesionó aquí</Badge>
      <InjuryNote :injury="here" :badge="false" :place="false" />
      <button
        v-if="canEdit && !left"
        type="button"
        class="btn-ghost btn-sm px-2 py-0.5"
        v-busy="injuryLoading"
        :disabled="busy || injuryLoading"
        @click="emit('editInjury', here!.id, false)"
      ><Icon icon="pen" class="mr-1 h-3 w-3" />Corregir la lesión</button>
    </div>
    <!-- Hacerle ficha: pasa a la plantilla con su nombre y sus asistencias de prueba -->
    <form v-if="canEdit && line.trialPlayerId && promoting" class="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-brand-500/40 bg-surface-2 p-2 sm:ml-9" @submit.prevent="emit('promote')">
      <p class="basis-full text-xs text-slate-600"><strong>{{ saved?.playerName }}</strong> pasa a la plantilla con ficha; lo que ya se le ha anotado en los entrenamientos se queda a su nombre.</p>
      <div class="min-w-0 flex-1 basis-40">
        <label class="label text-xs" :for="`pr-pos-${line.trialPlayerId}`">Posición</label>
        <SearchSelect :id="`pr-pos-${line.trialPlayerId}`" v-model="promotePosition" :options="positionOptions" size="sm" placeholder="Elige su posición" />
      </div>
      <button type="submit" class="btn-primary btn-sm py-1.5" v-busy="promoteBusy" :disabled="busy || !promotePosition" :title="promotePosition ? undefined : 'Elige su posición'">Hacerle ficha</button>
      <button type="button" class="btn-ghost btn-sm px-2 py-1.5" @click="emit('cancelPromote')">Cancelar</button>
    </form>
  </li>
</template>
