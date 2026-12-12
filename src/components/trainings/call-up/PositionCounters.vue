<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import type { CallUpGroup } from './callUp';

// Cuántos van convocados de cada posición (atenuado con el partido ya empezado).
defineProps<{ groups: CallUpGroup[]; closed: boolean }>();
</script>

<template>
  <div class="mb-3 flex flex-wrap gap-2" aria-label="Convocados por posición">
    <Badge
      v-for="g in groups"
      :key="g.key"
      :tone="!g.called ? 'plain' : closed ? 'slate' : 'blue'"
      class="gap-1.5"
      :title="`${g.called} de ${g.entries.length} ${g.label.toLowerCase()} convocados`"
    >
      {{ g.short }}<span class="tabular-nums">{{ g.called }}/{{ g.entries.length }}</span>
    </Badge>
  </div>
</template>
