<script setup lang="ts">
import VideoAnalysisProgress from '@/components/sheet/VideoAnalysisProgress.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import type { VideoAnalysisPartDto } from '@/types/api';
import { formatKickoff, videoPartLabels } from '@/utils/format';
import { duration, stateLabels, stateTones } from './videoProposal';

/**
 * Cómo va el análisis de un vídeo: su estado con los botones para pausarlo, cancelarlo o pedirlo, y lo que pasa mientras
 * no hay propuesta (comprimiéndose, en cola, analizándose, cancelado o fallido). Son dos piezas seguidas del bloque del
 * vídeo, sin envoltorio.
 */
defineProps<{
  part: VideoAnalysisPartDto;
  /** El análisis de vídeo está disponible en este servidor. */
  enabled: boolean;
  canManage: boolean;
  /** El vídeo que se está pausando o reanudando, cancelando o pidiendo, y si se está volcando la propuesta. */
  pausing: string | null;
  cancelling: string | null;
  requesting: string | null;
  applying: boolean;
}>();
const emit = defineEmits<{ 'toggle-pause': []; cancel: []; request: [] }>();
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <p class="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
      {{ videoPartLabels[part.part] }}
      <Badge :tone="stateTones[part.state]">
        <span v-if="part.state === 'Running'" class="busy-spinner mr-1 h-3 w-3" aria-hidden="true" />
        {{ stateLabels[part.state] }}<template v-if="part.state === 'Running' || part.pausedMidway"> · {{ part.progress }} %</template>
      </Badge>
      <span v-if="part.state === 'Ready' && part.finishedAt" class="text-xs font-normal text-slate-500">
        analizado el {{ formatKickoff(part.finishedAt) }}<template v-if="part.analyzerName"> con <strong class="font-semibold text-slate-700">{{ part.analyzerName }} {{ part.analyzerVersion }}</strong></template>
      </span>
    </p>
    <div v-if="canManage && ['Pending', 'Running', 'Paused'].includes(part.state)" class="flex flex-wrap gap-2">
      <button
        v-busy="pausing === part.videoId"
        type="button"
        :class="part.state === 'Paused' ? 'btn-primary' : 'btn-secondary'"
        class="px-3 py-1 text-xs"
        :disabled="pausing !== null || cancelling !== null || requesting !== null"
        :title="part.state === 'Paused' ? 'Sigue donde se quedó' : 'Para sin perder nada de lo analizado'"
        @click="emit('toggle-pause')"
      >
        <Icon :icon="part.state === 'Paused' ? 'play' : 'pause'" class="h-3 w-3" />{{ part.state === 'Paused' ? 'Reanudar' : 'Pausar' }}
      </button>
      <button
        v-busy="cancelling === part.videoId"
        type="button"
        class="btn-ghost btn-sm"
        :disabled="pausing !== null || cancelling !== null || requesting !== null"
        @click="emit('cancel')"
      >
        <Icon icon="xmark" class="h-3 w-3" />Cancelar
      </button>
    </div>
    <button
      v-if="canManage && enabled && ['NotRequested', 'Ready', 'Failed', 'Cancelled'].includes(part.state)"
      v-busy="requesting === part.videoId"
      type="button"
      :class="part.state === 'Ready' ? 'btn-secondary' : 'btn-primary'"
      class="px-3 py-1 text-xs"
      :disabled="requesting !== null || applying"
      :title="`Tarda ${duration(part)}`"
      @click="emit('request')"
    >
      <Icon :icon="part.state === 'NotRequested' || part.state === 'Cancelled' ? 'magnifying-glass' : 'rotate-right'" class="h-3 w-3" />
      {{ part.state === 'NotRequested' || part.state === 'Cancelled' ? 'Analizar el vídeo' : part.state === 'Failed' ? 'Volver a intentarlo' : 'Volver a analizar' }}
    </button>
  </div>

  <!-- Estados sin propuesta -->
  <p v-if="part.state === 'WaitingForVideo'" class="mt-2 text-sm text-slate-600">
    <Icon icon="hourglass-half" class="mr-1 h-3.5 w-3.5 text-warning" />El vídeo se está comprimiendo<template v-if="part.videoStatus === 'Processing'"> ({{ part.videoProgress }} %)</template>:
    <template v-if="enabled">el análisis empieza solo cuando termine.</template><template v-else>cuando termine se podrá ver, pero en este servidor no se analiza.</template>
  </p>
  <p v-else-if="part.state === 'NotRequested'" class="mt-2 text-sm text-slate-600">
    <template v-if="enabled">Este vídeo todavía no se ha analizado.</template>
    <template v-else>El análisis de vídeo no está disponible en este servidor: hace falta una máquina con tarjeta gráfica.</template>
  </p>
  <p v-else-if="part.state === 'Pending'" class="mt-2 text-sm text-slate-600">
    <Icon icon="clock" class="mr-1 h-3.5 w-3.5 text-warning" />En cola: empieza en cuanto el analizador quede libre (los vídeos van de uno en uno) y tarda {{ duration(part) }}.
    <span v-if="part.error" class="mt-1 block text-xs text-slate-500">Se vuelve a intentar: {{ part.error }}</span>
  </p>
  <p v-else-if="part.state === 'Cancelled'" class="mt-2 text-sm text-slate-600">
    Análisis cancelado<template v-if="part.finishedAt"> el {{ formatKickoff(part.finishedAt) }}</template>. El vídeo y el acta siguen como estaban; puedes volver a pedirlo cuando quieras.
  </p>
  <div v-else-if="part.state === 'Running' || part.state === 'Paused'">
    <VideoAnalysisProgress :part="part" />
    <p v-if="part.state === 'Running'" class="mt-2 text-2xs text-slate-400">Se analiza en segundo plano: puedes cerrar esta página y volver luego.</p>
  </div>
  <Alert v-else-if="part.state === 'Failed'" kind="error" class="mt-3">
    No se ha podido analizar el vídeo: {{ part.error ?? 'error desconocido' }}
  </Alert>
</template>
