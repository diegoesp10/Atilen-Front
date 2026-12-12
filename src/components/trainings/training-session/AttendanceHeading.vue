<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { TrainingSessionDto } from '@/types/api';

// La cabecera de la asistencia: cómo se cuenta (en la ayuda) y, para quien ve la lista con nombres, las cuentas de cada
// respuesta.
defineProps<{ session: TrainingSessionDto; supervises: boolean }>();
</script>

<template>
  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
    <h3 class="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-slate-500">
      Asistencia
      <InfoTip label="Cómo se cuenta la asistencia">
        <p>Cada jugador contesta desde su agenda si va o si no podrá ir, con el motivo si quiere; hasta que empieza la sesión puede cambiar de idea.</p>
        <p class="mt-1.5">El doble check cuenta a los que han contestado y el verificado, a los que han confirmado que van. Los lesionados no entrenan: no tienen que contestar ni cuentan como faltas.</p>
        <p class="mt-1.5">{{ supervises ? 'Quién ha contestado y qué, y el motivo de cada falta, solo lo veis el cuerpo técnico y el club: cada jugador ve su línea y este resumen, sin nombres.' : 'Tu respuesta y tu motivo solo los ven el cuerpo técnico y el club. De tus compañeros ves cuántos, nunca quiénes.' }}</p>
      </InfoTip>
    </h3>
    <div v-if="supervises" class="flex flex-wrap items-center gap-1.5 text-xs">
      <Badge v-if="session.counts.expected || !session.started" tone="blue">{{ session.counts.expected }} cuentan con venir</Badge>
      <Badge v-if="session.counts.willMiss" tone="amber">{{ session.counts.willMiss === 1 ? '1 avisa que falta' : `${session.counts.willMiss} avisan que faltan` }}</Badge>
      <Badge v-if="session.counts.attended" tone="green">{{ session.counts.attended }} vinieron</Badge>
      <Badge v-if="session.counts.missed" tone="red">{{ session.counts.missed }} faltaron</Badge>
    </div>
  </div>
</template>
