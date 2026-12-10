<script setup lang="ts">
import { computed } from 'vue';
import type { HighlightQuotaDto } from '@/types/highlights';

/**
 * Las jugadas destacadas del técnico en «Mi suscripción»: cuántas tiene guardadas de las que puede tener y quién se las
 * cubre (su club o su licencia individual). Las suyas, en su agenda.
 */
const props = defineProps<{ quota: HighlightQuotaDto }>();

const highlightsLink = { name: 'agenda-highlights' };
const percent = computed(() => (props.quota.max > 0 ? Math.min(100, (props.quota.saved / props.quota.max) * 100) : 100));
const coveredBy = computed(() => {
  const q = props.quota;
  if (q.clubName) return `Te las cubre ${q.clubName}.`;
  if (q.ownLicense) return 'Te las cubre tu licencia individual.';
  return 'Sin licencia vigente no puedes guardar más; las que tienes se conservan.';
});
const covered = computed(() => !!props.quota.clubName || props.quota.ownLicense);
const full = computed(() => covered.value && props.quota.saved >= props.quota.max);
</script>

<template>
  <section class="card flex flex-col" aria-labelledby="subscription-my-highlights">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <h2 id="subscription-my-highlights" class="font-semibold text-slate-900">Tus jugadas destacadas</h2>
      <RouterLink :to="highlightsLink" class="tap-target text-sm font-medium text-accent-400 hover:underline">Ver tus jugadas</RouterLink>
    </div>
    <p class="mt-4 text-sm text-slate-600">
      <strong class="font-figures text-2xl font-extrabold tabular-nums text-slate-900">{{ quota.saved }}</strong> de {{ quota.max }} guardadas
    </p>
    <div
      class="mt-2 h-2 overflow-hidden rounded-full bg-surface-3"
      role="meter"
      :aria-valuenow="Math.round(percent)"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="`Jugadas destacadas guardadas: ${quota.saved} de ${quota.max}`"
    >
      <div class="h-full rounded-full" :class="full || !covered ? 'bg-warning' : 'bg-brand-500'" :style="{ width: `${quota.saved > 0 ? Math.max(percent, 2) : 0}%` }" />
    </div>
    <p class="mt-2 text-xs" :class="covered ? 'text-slate-500' : 'font-semibold text-warning'">{{ coveredBy }}</p>
    <p v-if="full" class="mt-1 text-xs font-semibold text-warning">Ya tienes el máximo: borra alguna para guardar otra.</p>
  </section>
</template>
