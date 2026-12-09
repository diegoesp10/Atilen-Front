<script setup lang="ts">
import { hasMoments } from '@/components/sheet/videoMoments';
import Alert from '@/components/ui/Alert.vue';
import type { VideoAnalysisPartDto, VideoAnalysisQualityDto } from '@/types/api';
import { ballKnownPct, metres, percent } from './videoProposal';

/**
 * Cuánto se puede fiar uno de la propuesta de un vídeo ya analizado: balón visto, campo calibrado, tramo y medidas, con
 * los avisos de calidad baja, de medidas genéricas y de un análisis anterior a poder ver cada acción. Piezas sueltas del
 * bloque del vídeo, sin envoltorio.
 */
defineProps<{
  part: VideoAnalysisPartDto;
  quality: VideoAnalysisQualityDto;
  canManage: boolean;
  /** El análisis de vídeo está disponible en este servidor. */
  enabled: boolean;
}>();
</script>

<template>
  <dl class="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
    <!-- Desde Ojeador 2.3.0, sobre el tiempo en juego: con el balón parado, no verlo no es un fallo -->
    <div v-if="quality.ballSeenInPlayPct != null" class="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <dt class="eyebrow">Balón visto en juego</dt>
      <dd class="mt-0.5 font-figures text-xl font-extrabold tabular-nums" :class="quality.lowBall ? 'text-warning' : 'text-slate-900'">{{ percent(quality.ballSeenInPlayPct) }} %</dd>
      <dd v-if="quality.ballTrackedInPlayPct != null" class="text-2xs text-slate-500">con la trayectoria: {{ percent(quality.ballTrackedInPlayPct) }} %</dd>
      <dd v-if="quality.inPlayPct != null" class="text-2xs text-slate-500" title="Sin fueras, faltas, saques ni cambios: el resto del tiempo el balón está parado">en juego el {{ percent(quality.inPlayPct) }} % del tramo</dd>
    </div>
    <div v-else class="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <dt class="eyebrow">Fotogramas con balón</dt>
      <dd class="mt-0.5 font-figures text-xl font-extrabold tabular-nums" :class="quality.lowBall ? 'text-warning' : 'text-slate-900'">{{ percent(quality.ballFramesPct) }} %</dd>
      <dd v-if="ballKnownPct(part) !== null" class="text-2xs text-slate-500">con la trayectoria: {{ percent(ballKnownPct(part)!) }} %</dd>
    </div>
    <div class="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <dt class="eyebrow">Campo calibrado</dt>
      <dd class="mt-0.5 font-figures text-xl font-extrabold tabular-nums" :class="quality.lowCalibration ? 'text-warning' : 'text-slate-900'">{{ percent(quality.calibratedFramesPct) }} %</dd>
    </div>
    <div class="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <dt class="eyebrow">Tramo analizado</dt>
      <dd class="mt-0.5 font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ Math.max(1, Math.round(quality.analyzedSeconds / 60)) }} min</dd>
    </div>
    <div class="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <dt class="eyebrow">Campo</dt>
      <dd class="mt-0.5 font-figures text-xl font-extrabold tabular-nums text-slate-900">
        <template v-if="quality.pitchLengthM && quality.pitchWidthM">{{ metres(quality.pitchLengthM) }} × {{ metres(quality.pitchWidthM) }} m</template>
        <template v-else>—</template>
      </dd>
      <dd v-if="quality.genericPitch" class="text-2xs text-slate-500">medidas genéricas</dd>
    </div>
  </dl>
  <Alert v-if="quality.lowBall || quality.lowCalibration || quality.lowRead" kind="warning" class="mt-3">
    <strong>Calidad baja: tómalo como orientación.</strong>
    <template v-if="quality.lowRead && quality.readFramesPct !== null"> Solo se pudo leer el {{ percent(quality.readFramesPct) }} % de los fotogramas del vídeo (el archivo parece dañado o cortado): todo sale de menos; prueba a volver a subirlo.</template>
    <template v-if="quality.lowBall"> El balón solo se ve en el {{ percent(quality.ballSeenInPlayPct ?? quality.ballFramesPct) }} % {{ quality.ballSeenInPlayPct != null ? 'del tiempo en juego' : 'de los fotogramas' }}: la posesión se mide solo sobre el tiempo con balón y, si su confianza es baja, no se vuelca al acta; los pases y las recuperaciones salen de menos.</template>
    <template v-if="quality.lowCalibration"> El campo solo se ha podido calibrar en el {{ percent(quality.calibratedFramesPct) }} %: fueras, córners y tiros salen de menos.</template>
    Mejora con una cámara fija y alta y el juego lo más cerca posible.
  </Alert>
  <p v-if="quality.genericPitch" class="mt-2 text-xs text-slate-500">
    El campo se ha calibrado con medidas genéricas (120 × 70 m). No hacen falta para la posesión ni para los tiros; las reales, que el club del equipo local
    puede apuntar en la ficha de su equipo, afinan las distancias y los tercios del campo.
  </p>
  <p v-if="!hasMoments(part)" class="mt-2 text-xs text-slate-500">
    <Icon icon="circle-info" class="mr-1 h-3 w-3 text-slate-400" />Este análisis es de antes de poder ver cada acción en el vídeo.
    <template v-if="canManage && enabled">Si lo vuelves a analizar, cada pase, recuperación, tiro, falta, córner o saque tendrá su botón para verlo en el momento en que pasó.</template>
    <template v-else>Con un análisis nuevo, cada acción tendrá su botón para verla en el momento en que pasó.</template>
  </p>
</template>
