<script setup lang="ts">
import InfoTip from '@/components/ui/InfoTip.vue';
import type { SubscriptionHighlightsDto } from '@/types/subscription';

/**
 * Las jugadas destacadas que cubre ahora la licencia del club: las de sus jugadores (unas cuantas a la vez a cada uno) y
 * las de su cuerpo técnico (todas, hasta el máximo por cuenta). Las de cada jugador, en /club/jugadas.
 */
defineProps<{ highlights: SubscriptionHighlightsDto }>();

const highlightsLink = { name: 'club-highlights' };
</script>

<template>
  <section class="card flex flex-col" aria-labelledby="subscription-highlights">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div class="flex items-center gap-1">
        <h2 id="subscription-highlights" class="font-semibold text-slate-900">Jugadas destacadas</h2>
        <InfoTip label="Qué jugadas cubre la licencia del club">
          La licencia cubre a cada jugador {{ highlights.perPlayer }} jugadas a la vez y al cuerpo técnico todas las suyas, hasta
          {{ highlights.perStaff }} por persona. Un jugador con su licencia individual guarda más, y cuando se va del club sus jugadas
          pasan a su cuenta y dejan de contar aquí.
        </InfoTip>
      </div>
      <RouterLink :to="highlightsLink" class="tap-target text-sm font-medium text-accent-400 hover:underline">Las de tus jugadores</RouterLink>
    </div>
    <dl class="mt-4 grid grid-cols-2 gap-3">
      <div class="min-w-0 rounded-xl border border-line bg-surface-2 p-3">
        <dt class="text-xs text-slate-500">De tus jugadores</dt>
        <dd class="mt-1 font-figures text-2xl font-extrabold leading-none tabular-nums text-slate-900">{{ highlights.players }}</dd>
        <dd class="mt-1 text-xs text-slate-500">{{ highlights.perPlayer }} a la vez por jugador</dd>
      </div>
      <div class="min-w-0 rounded-xl border border-line bg-surface-2 p-3">
        <dt class="text-xs text-slate-500">Del cuerpo técnico</dt>
        <dd class="mt-1 font-figures text-2xl font-extrabold leading-none tabular-nums text-slate-900">{{ highlights.staff }}</dd>
        <dd class="mt-1 text-xs text-slate-500">Hasta {{ highlights.perStaff }} por persona</dd>
      </div>
    </dl>
  </section>
</template>
