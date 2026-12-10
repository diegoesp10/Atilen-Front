<script setup lang="ts">
import DisciplineBadge from '@/components/squads/DisciplineBadge.vue';
import GroundCard from '@/components/trainings/GroundCard.vue';
import InjuryNote from '@/components/trainings/InjuryNote.vue';
import SuspensionNote from '@/components/trainings/SuspensionNote.vue';
import Badge from '@/components/ui/Badge.vue';
import type { CallUpEntryDto, CallUpResponse, MatchCallUpDto } from '@/types/api';
import { warnedDiscipline } from '@/utils/discipline';
import { callUpResponseLabels, callUpResponseTone, formatKickoff } from '@/utils/format';

// La línea del jugador que mira; antes de enviarse la convocatoria, ni va ni deja de ir. Desde aquí la firma (si va) o
// da el «Enterado» (si no va).
defineProps<{
  callUp: MatchCallUpDto;
  mine: CallUpEntryDto;
  sent: boolean;
  /** Firmando: el botón da vueltas. */
  responding: boolean;
  /** Hay otra acción en marcha: no se puede firmar todavía. */
  busy: boolean;
}>();
const emit = defineEmits<{ respond: [response: CallUpResponse] }>();
</script>

<template>
  <section class="card mb-6" :class="sent && mine.called ? 'border-brand-500/50' : ''">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-lg font-semibold text-slate-900">{{ !sent ? 'Convocatoria sin enviar' : mine.called ? 'Vas convocado' : 'No vas convocado' }}</p>
        <p class="text-sm text-slate-600">
          <template v-if="!sent">El cuerpo técnico todavía no la ha enviado: cuando lo haga, te llegará un aviso con si vas o no.</template>
          <template v-else-if="mine.called && callUp.meetAt">Cita: {{ formatKickoff(callUp.meetAt) }}.</template>
          <template v-else-if="mine.called">El cuerpo técnico no ha puesto hora de cita.</template>
          <template v-else-if="mine.suspended">Estás sancionado para este partido: no puedes ir convocado.</template>
          <template v-else-if="mine.injured">Estás lesionado el día del partido: no puedes ir convocado.</template>
          <template v-else>Esta vez el cuerpo técnico no cuenta contigo para el partido.</template>
        </p>
        <SuspensionNote v-if="mine.suspended" :suspension="mine.suspension" class="mt-1" />
        <InjuryNote v-if="mine.injured" :injury="mine.injury" class="mt-1" />
        <p v-if="!callUp.closed && mine.warned" class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-warning">
          <DisciplineBadge :discipline="warnedDiscipline(mine)" />Llevas {{ mine.cycleYellows }} amarillas: con una más te pierdes el siguiente partido de liga.
        </p>
        <GroundCard v-if="mine.called && (callUp.meetGround || callUp.meetPlace)" :ground="callUp.meetGround" :place="callUp.meetPlace" class="mt-2" />
        <p v-if="callUp.notes" class="mt-1 whitespace-pre-line text-sm text-slate-700">{{ callUp.notes }}</p>
      </div>
      <div v-if="sent" class="flex flex-wrap items-center gap-2">
        <Badge :tone="mine.called ? callUpResponseTone[mine.response] : mine.response === 'Acknowledged' ? 'slate' : 'amber'">
          {{ mine.called ? callUpResponseLabels[mine.response] : mine.response === 'Acknowledged' ? 'Enterado' : 'Sin firmar' }}
        </Badge>
        <template v-if="!callUp.closed">
          <button v-if="mine.called && mine.response !== 'Confirmed'" v-busy="responding" type="button" class="btn-primary btn-sm py-1.5" :disabled="busy" @click="emit('respond', 'Confirmed')"><Icon icon="check" class="mr-1.5 h-3 w-3" />Firmar la convocatoria</button>
          <button v-else-if="!mine.called && mine.response !== 'Acknowledged'" v-busy="responding" type="button" class="btn-secondary btn-sm py-1.5" :disabled="busy" @click="emit('respond', 'Acknowledged')">Enterado</button>
        </template>
      </div>
    </div>
    <p v-if="sent && mine.called && !callUp.closed" class="mt-2 text-xs text-slate-500">Si no vas a poder ir, díselo a tu cuerpo técnico: la convocatoria la cambian ellos.</p>
  </section>
</template>
