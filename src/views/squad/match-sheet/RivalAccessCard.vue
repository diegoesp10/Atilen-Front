<script setup lang="ts">
import { passPrice } from '@/utils/format';
import type { RivalAccessState, RivalSheet } from './useRivalAccess';

/** Bajo el marcador, lo interno del rival en este partido: el pase que ya se tiene, el aprobado, el pendiente o pedirlo. */
defineProps<{ state: RivalAccessState; rival: RivalSheet; matchId: string }>();
const emit = defineEmits<{ request: [] }>();
</script>

<template>
  <div class="card mt-4 flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-slate-600">
    <template v-if="state === 'pass'">
      <p><Icon icon="ticket" class="mr-1.5 h-3.5 w-3.5 text-accent-400" />Tienes un pase de lo interno de <strong class="text-slate-900">{{ rival.teamName }}</strong> en este partido.</p>
      <RouterLink :to="{ name: 'match', params: { matchId }, query: { vista: 'visitante' } }" class="btn-secondary btn-sm">Verlo</RouterLink>
    </template>
    <template v-else-if="state === 'ready'">
      <p>El club de <strong class="text-slate-900">{{ rival.teamName }}</strong> ha aprobado tu solicitud ({{ passPrice(rival.access.readyPassPriceCents ?? 0, rival.access.currency) }}).</p>
      <RouterLink :to="{ name: 'pass', params: { code: rival.access.readyPassCode } }" class="btn-primary btn-sm"><Icon icon="ticket" class="mr-1.5 h-3 w-3" />Canjear el pase</RouterLink>
    </template>
    <template v-else-if="state === 'pending'">
      <p><Icon icon="hourglass-half" class="mr-1 h-3.5 w-3.5 text-warning" />Tu solicitud a <strong class="text-slate-900">{{ rival.teamName }}</strong> está pendiente: su club todavía no la ha decidido.</p>
      <RouterLink :to="{ name: 'my-passes', query: { tab: 'solicitudes' } }" class="btn-ghost btn-sm">Mis solicitudes</RouterLink>
    </template>
    <template v-else>
      <p>
        <strong class="text-slate-900">{{ rival.teamName }}</strong> da acceso a lo interno de este partido:
        acta interna {{ passPrice(rival.access.sheetPriceCents, rival.access.currency) }}<template v-if="rival.access.hasVideo"> · vídeo {{ passPrice(rival.access.videoPriceCents, rival.access.currency) }}</template>.
      </p>
      <button type="button" class="btn-secondary btn-sm" @click="emit('request')"><Icon icon="ticket" class="mr-1.5 h-3 w-3" />Solicitar acceso</button>
    </template>
  </div>
</template>
