<script setup lang="ts">
import InjuryNote from '@/components/trainings/InjuryNote.vue';
import MyAttendanceBadge from '@/components/trainings/MyAttendanceBadge.vue';
import Badge from '@/components/ui/Badge.vue';
import type { TrainingAttendanceDto, TrainingSessionDto } from '@/types/api';

// El jugador: su línea, si va o no podrá ir (y por qué); lesionado, solo su lesión, porque no tiene que avisar.
defineProps<{
  session: TrainingSessionDto;
  mine: TrainingAttendanceDto;
  /** Enviando la respuesta: el botón da vueltas. */
  answering: boolean;
  /** Hay una acción en marcha. */
  busy: boolean;
}>();
const absenceOpen = defineModel<boolean>('absenceOpen', { required: true });
const absenceReason = defineModel<string>('absenceReason', { required: true });
const emit = defineEmits<{ report: [willMiss: boolean] }>();
</script>

<template>
  <div class="mb-3 rounded-lg border border-line bg-surface-2 p-3" data-test="my-attendance">
    <div v-if="mine.injured" class="text-sm text-slate-700">
      <p class="mb-1">Estás lesionado: no entrenas y no tienes que avisar. Cuando te den el alta, el cuerpo técnico la apunta.</p>
      <InjuryNote :injury="mine.injury" />
    </div>
    <div v-else class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-slate-700">
        <MyAttendanceBadge :status="mine.status" :confirmed="!!mine.respondedAt" />
        <span v-if="mine.reason" class="ml-1 text-xs text-slate-500">({{ mine.reason }})</span>
      </p>
      <div v-if="!session.started" class="flex flex-wrap gap-2">
        <button v-if="mine.status === 'WillMiss'" v-busy="answering" type="button" class="btn-secondary btn-sm" :disabled="busy" @click="emit('report', false)">Al final sí voy</button>
        <template v-else-if="!absenceOpen">
          <button v-if="!mine.respondedAt" v-busy="answering" type="button" class="btn-primary btn-sm" :disabled="busy" @click="emit('report', false)"><Icon icon="check" class="mr-1 h-3 w-3" />Voy</button>
          <button type="button" class="btn-secondary btn-sm" :disabled="busy" @click="absenceOpen = true">No podré ir</button>
        </template>
      </div>
    </div>
    <p v-if="!mine.injured && mine.hereInjury" class="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
      <Badge tone="red"><Icon icon="user-injured" class="mr-1 h-2.5 w-2.5" />Te lesionaste aquí</Badge>
      <InjuryNote :injury="mine.hereInjury" :badge="false" :place="false" />
    </p>
    <form v-if="absenceOpen && !session.started && !mine.injured" class="mt-2 flex flex-wrap gap-2" @submit.prevent="emit('report', true)">
      <input v-model="absenceReason" type="text" maxlength="200" class="input min-w-0 flex-1 px-2 py-1 text-sm" placeholder="Motivo (opcional): trabajo, examen, lesión…" />
      <button v-busy="answering" type="submit" class="btn-primary btn-sm" :disabled="busy">Avisar al cuerpo técnico</button>
      <button type="button" class="btn-ghost btn-sm px-2" @click="absenceOpen = false">Cancelar</button>
    </form>
  </div>
</template>
