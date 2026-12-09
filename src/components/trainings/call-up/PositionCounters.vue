<script setup lang="ts">
import type { CallUpGroup } from './callUp';

// Cuántos van convocados de cada posición (atenuado con el partido ya empezado).
defineProps<{ groups: CallUpGroup[]; closed: boolean }>();
</script>

<template>
  <div class="mb-3 flex flex-wrap gap-2" aria-label="Convocados por posición">
    <span
      v-for="g in groups"
      :key="g.key"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition"
      :class="!g.called ? 'border-line text-slate-500' : closed ? 'border-line bg-surface-2 text-slate-700' : 'border-brand-500/40 bg-brand-500/10 text-slate-800'"
      :title="`${g.called} de ${g.entries.length} ${g.label.toLowerCase()} convocados`"
    >
      <strong class="font-display">{{ g.short }}</strong>
      <span class="tabular-nums"><span :class="g.called ? (closed ? 'font-semibold' : 'font-semibold text-brand-500') : ''">{{ g.called }}</span><span class="text-slate-400">/{{ g.entries.length }}</span></span>
    </span>
  </div>
</template>
