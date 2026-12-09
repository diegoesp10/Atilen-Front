<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import Modal from '@/components/ui/Modal.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { AdminVideoAnalysisDto, AdminVideoDto, VideoAnalysisState } from '@/types/api';
import { formatKickoff, type Tone } from '@/utils/format';
import { failureCauseHints, failureCauseLabels, formatStageTime, stageLabel } from './videoAnalysis';

/**
 * El análisis del Ojeador de un vídeo por dentro, para el administrador: por qué falló (causa y motivo), cuánto tardó cada
 * etapa del último intento y la salida de error del analizador, que es donde está la traza del fallo.
 */
const props = defineProps<{ token: string; video: AdminVideoDto }>();
const emit = defineEmits<{ close: []; unauthorized: [] }>();

const data = shallowRef<AdminVideoAnalysisDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const copied = ref(false);

onMounted(async () => {
  try {
    data.value = await adminApi.videoAnalysis(props.token, props.video.id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
});

const statusLabels: Partial<Record<VideoAnalysisState, string>> = {
  Pending: 'En cola',
  Running: 'Analizándose',
  Paused: 'En pausa',
  Ready: 'Analizado',
  Failed: 'Falló',
  Cancelled: 'Cancelado',
};
const statusTone: Partial<Record<VideoAnalysisState, Tone>> = { Pending: 'slate', Running: 'blue', Paused: 'amber', Ready: 'green', Failed: 'red', Cancelled: 'slate' };

const failed = computed(() => data.value?.status === 'Failed');
const longest = computed(() => Math.max(1, ...(data.value?.stages.map((s) => s.seconds) ?? [])));
const total = computed(() => data.value?.stages.reduce((sum, s) => sum + s.seconds, 0) ?? 0);

/** La etapa en la que falló: la última apuntada, si el análisis está fallido. */
const failedStage = computed(() => (failed.value ? (data.value?.stages.at(-1)?.stage ?? null) : null));

function barClass(index: number, current: boolean) {
  if (current) return 'bg-brand-500 animate-pulse';
  if (failed.value && index === (data.value?.stages.length ?? 0) - 1) return 'bg-danger';
  return 'bg-brand-500';
}

async function copyDiagnostics() {
  if (!data.value?.diagnostics) return;
  await navigator.clipboard.writeText(data.value.diagnostics.text);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>

<template>
  <Modal :open="true" :title="`Ojeador · ${video.title}`" size="lg" @close="emit('close')">
    <LoadingState v-if="loading" label="Cargando el análisis" />
    <Alert v-else-if="error" kind="error">{{ error }}</Alert>

    <div v-else-if="data" class="space-y-5 text-sm">
      <div class="flex flex-wrap items-center gap-2">
        <Badge :tone="statusTone[data.status] ?? 'slate'">{{ statusLabels[data.status] ?? data.status }}</Badge>
        <span v-if="data.analyzer" class="text-slate-700">{{ data.analyzer }}</span>
        <span class="text-xs text-slate-500">{{ data.attempts === 1 ? '1 intento' : `${data.attempts} intentos` }}</span>
      </div>

      <dl class="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
        <div class="flex gap-1.5"><dt class="text-slate-500">Pedido</dt><dd class="text-slate-900">{{ formatKickoff(data.requestedAt) }}</dd></div>
        <div v-if="data.startedAt" class="flex gap-1.5"><dt class="text-slate-500">Empezó</dt><dd class="text-slate-900">{{ formatKickoff(data.startedAt) }}</dd></div>
        <div v-if="data.finishedAt" class="flex gap-1.5"><dt class="text-slate-500">Terminó</dt><dd class="text-slate-900">{{ formatKickoff(data.finishedAt) }}</dd></div>
        <div v-if="data.pausedSeconds" class="flex gap-1.5"><dt class="text-slate-500">En pausa</dt><dd class="text-slate-900">{{ formatStageTime(data.pausedSeconds) }}</dd></div>
        <div v-if="data.workerId" class="flex min-w-0 gap-1.5 sm:col-span-2">
          <dt class="text-slate-500">Trabajador</dt>
          <dd class="min-w-0 break-all font-figures text-slate-700">{{ data.workerId }}</dd>
        </div>
      </dl>

      <section v-if="data.failureCause || data.error" class="space-y-1.5 rounded-lg border border-danger/30 bg-danger/5 p-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <Icon icon="triangle-exclamation" class="h-3.5 w-3.5 text-danger" />
          <h3 class="font-semibold text-slate-900">
            {{ data.failureCause ? failureCauseLabels[data.failureCause] : 'Falló' }}<template v-if="failedStage"> · en «{{ stageLabel(failedStage) }}»</template>
          </h3>
          <InfoTip v-if="data.failureCause" :label="`Qué quiere decir «${failureCauseLabels[data.failureCause]}»`">
            {{ failureCauseHints[data.failureCause] }}
            <template v-if="!failed"> El análisis vuelve a la cola mientras le queden intentos.</template>
          </InfoTip>
        </div>
        <p v-if="data.error" class="break-words text-xs text-slate-700">{{ data.error }}</p>
      </section>

      <section class="space-y-2">
        <div class="flex items-center gap-1.5">
          <h3 class="font-semibold text-slate-900">Tiempo de cada etapa</h3>
          <InfoTip label="Cómo se cuentan los tiempos">
            Del último intento, sin contar las pausas. La primera etapa es bajar el vídeo al equipo del trabajador y arrancar el analizador;
            las demás las cuenta el propio analizador. Si el análisis falló, la última etapa es en la que falló.
          </InfoTip>
        </div>
        <p v-if="data.stages.length === 0" class="text-xs text-slate-500">
          Sin tiempos: todavía no ha empezado o se analizó antes de que se apuntaran.
        </p>
        <ul v-else class="space-y-1.5">
          <li v-for="(s, i) in data.stages" :key="`${s.stage}-${i}`" class="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-2 text-xs">
            <span class="truncate text-slate-700" :title="stageLabel(s.stage)">{{ stageLabel(s.stage) }}</span>
            <span class="h-2 overflow-hidden rounded-full bg-slate-100">
              <span class="block h-full rounded-full" :class="barClass(i, s.current)" :style="{ width: `${Math.max(2, (100 * s.seconds) / longest)}%` }" />
            </span>
            <span class="whitespace-nowrap text-right tabular-nums text-slate-900">
              {{ formatStageTime(s.seconds) }}<template v-if="s.current"> · en curso</template>
            </span>
          </li>
          <li class="flex justify-end border-t border-slate-100 pt-1.5 text-xs text-slate-500">
            En total <span class="ml-1 font-semibold tabular-nums text-slate-900">{{ formatStageTime(total) }}</span>
          </li>
        </ul>
      </section>

      <section v-if="data.diagnostics" class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <h3 class="font-semibold text-slate-900">Salida de error del analizador</h3>
            <InfoTip label="Qué es la salida de error">
              Lo que escribió el analizador mientras trabajaba en el intento que falló: avisos y, al final, la traza del error. Las rutas de su
              equipo van cambiadas: «&lt;salida&gt;» es la carpeta del análisis, «&lt;analizador&gt;» la del Ojeador y «~» la del usuario.
              De una muy larga se guarda el principio y el final.
            </InfoTip>
          </div>
          <button type="button" class="btn-ghost btn-sm" @click="copyDiagnostics">
            <Icon :icon="copied ? 'check' : 'copy'" class="mr-1.5 h-3 w-3" />{{ copied ? 'Copiada' : 'Copiar' }}
          </button>
        </div>
        <p class="text-xs text-slate-500">Intento {{ data.diagnostics.attempt }} · {{ formatKickoff(data.diagnostics.capturedAt) }}</p>
        <pre class="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 font-figures text-2xs text-slate-800">{{ data.diagnostics.text }}</pre>
      </section>
    </div>
  </Modal>
</template>
