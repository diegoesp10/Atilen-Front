<script setup lang="ts">
import type { MatchCallUpDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';

// Las cuentas de la convocatoria enviada: la entrega (a cuántos les ha llegado y cuántos la han abierto), solo para el
// cuerpo técnico y el club, con el reenvío a quien no la ha visto; y las firmas, para todos.
defineProps<{
  callUp: MatchCallUpDto;
  canEdit: boolean;
  /** Con cuenta, le ha llegado y no la ha abierto. */
  unseen: number;
  /** Reenviando: el botón da vueltas. */
  resending: boolean;
  /** Hay una acción en marcha: no se reenvía todavía. */
  busy: boolean;
}>();
const emit = defineEmits<{ resend: [] }>();
</script>

<template>
  <section v-if="callUp.status === 'Published' && (callUp.canEdit || callUp.canSupervise)" class="card text-sm">
    <h3 class="mb-2 font-semibold text-slate-900">Entrega</h3>
    <ul class="space-y-1">
      <li class="flex justify-between gap-2"><span class="text-slate-600"><Icon icon="check" class="mr-1.5 h-3 w-3 text-slate-400" />Enviada</span><strong class="tabular-nums text-slate-700">{{ callUp.counts.sent }}</strong></li>
      <li class="flex justify-between gap-2"><span class="text-slate-600"><Icon icon="check-double" class="mr-1.5 h-3 w-3 text-success" />Vista</span><strong class="tabular-nums text-success">{{ callUp.counts.seen }}</strong></li>
    </ul>
    <button v-if="canEdit && unseen > 0" v-busy="resending" type="button" class="btn-secondary btn-sm mt-3 w-full py-1.5" :disabled="busy" @click="emit('resend')"><Icon icon="paper-plane" class="mr-1.5 h-3 w-3" />Reenviar a quien no la ha visto ({{ unseen }})</button>
    <p class="mt-2 text-xs text-slate-500">Un check: le ha llegado el aviso. Doble check verde: la ha abierto. La firma va aparte.</p>
  </section>

  <section v-if="callUp.status === 'Published'" class="card text-sm">
    <h3 class="mb-2 font-semibold text-slate-900">Firmas</h3>
    <ul class="space-y-1">
      <li class="flex justify-between gap-2"><span class="text-slate-600">Convocados que han firmado</span><strong class="tabular-nums text-success">{{ callUp.counts.confirmed }}</strong></li>
      <li class="flex justify-between gap-2"><span class="text-slate-600">Sin firmar</span><strong class="tabular-nums text-warning">{{ callUp.counts.pending }}</strong></li>
      <li class="flex justify-between gap-2"><span class="text-slate-600">No convocados enterados</span><strong class="tabular-nums text-slate-700">{{ callUp.counts.acknowledged }}</strong></li>
    </ul>
    <p v-if="callUp.publishedAt" class="mt-2 text-xs text-slate-500">Enviada el {{ formatKickoff(callUp.publishedAt) }}.</p>
  </section>
</template>
