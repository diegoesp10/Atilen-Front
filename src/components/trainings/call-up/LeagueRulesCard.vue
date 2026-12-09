<script setup lang="ts">
// Cómo salen las sanciones de liga que impiden convocar, con cuántos sancionados y apercibidos hay para este partido.
defineProps<{ suspendedCount: number; warnedCount: number }>();
</script>

<template>
  <section class="card text-sm" aria-labelledby="cu-rules">
    <h3 id="cu-rules" class="mb-1.5 flex items-center gap-2 font-semibold text-slate-900"><Icon icon="circle-info" class="h-3.5 w-3.5 text-accent-400" />Sanciones de liga</h3>
    <p class="text-slate-600">
      La 5.ª amarilla (y la 10.ª, la 15.ª…) y cada expulsión dejan al jugador sin el siguiente partido de liga: no se le puede convocar ni ponerle en el acta.
      Con 4 amarillas en el ciclo está apercibido: puede ir, pero una más le deja fuera del siguiente.
    </p>
    <p class="mt-1.5 text-xs text-slate-500">
      Salen de las tarjetas de las actas: la oficial de la federación cuando está cerrada y, mientras tanto, la interna. Cuando el comité de competición publica la sanción de un jugador, cuentan los partidos que pone (una roja directa puede costar varios); hasta entonces, el mínimo.
    </p>
    <p v-if="suspendedCount" class="mt-1.5 text-xs font-medium text-danger">{{ suspendedCount === 1 ? '1 jugador sancionado' : `${suspendedCount} jugadores sancionados` }} para este partido.</p>
    <p v-if="warnedCount" class="mt-1 text-xs font-medium text-warning">{{ warnedCount === 1 ? '1 jugador apercibido' : `${warnedCount} jugadores apercibidos` }}.</p>
  </section>
</template>
