<script setup lang="ts">
import { computed } from 'vue';
import { DEFAULT_COUNT, rowWidth, type SkeletonShape } from './shapes';

// El esqueleto de LoadingState: la forma de lo que va a llegar, con un brillo que la recorre (.skeleton, style.css).
// Solo lo pinta LoadingState; las páginas no lo usan sueltas.
const props = defineProps<{ shape: SkeletonShape; count?: number }>();

const rows = computed(() => props.count ?? DEFAULT_COUNT[props.shape]);
// Barras de un gráfico de mentira: alturas distintas, siempre las mismas.
const bars = computed(() => Array.from({ length: rows.value }, (_, i) => `${28 + (((i + 1) * 41) % 64)}%`));
</script>

<template>
  <div v-if="shape === 'page'" class="space-y-6">
    <div class="space-y-2.5">
      <span class="skeleton block h-7 w-3/5 max-w-md" />
      <span class="skeleton block h-3.5 w-4/5 max-w-xl" />
    </div>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
      <div v-for="n in rows" :key="n" class="card space-y-3">
        <span class="skeleton block h-4 w-2/5" />
        <span class="skeleton block h-3" :style="{ width: rowWidth(n, 70, 30) }" />
        <span class="skeleton block h-3" :style="{ width: rowWidth(n + 1, 50, 35) }" />
        <span class="skeleton block h-3 w-1/3" />
      </div>
    </div>
  </div>

  <div v-else-if="shape === 'profile'" class="space-y-6">
    <div class="card flex items-center gap-4 sm:gap-6">
      <span class="skeleton h-16 w-16 shrink-0 rounded-full sm:h-24 sm:w-24" />
      <div class="min-w-0 flex-1 space-y-2.5">
        <span class="skeleton block h-3 w-24 max-w-full" />
        <span class="skeleton block h-7 w-4/5 max-w-md" />
        <span class="skeleton block h-3 w-3/5 max-w-xs" />
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div v-for="n in 4" :key="n" class="card space-y-2">
        <span class="skeleton block h-3 w-1/2" />
        <span class="skeleton block h-6 w-2/3" />
      </div>
    </div>
    <div class="card space-y-3.5">
      <span class="skeleton block h-4 w-1/3 max-w-xs" />
      <div v-for="n in rows" :key="n" class="flex items-center gap-3">
        <span class="skeleton h-8 w-8 shrink-0 rounded-full" />
        <span class="skeleton h-3" :style="{ width: rowWidth(n, 35, 35) }" />
        <span class="skeleton ml-auto h-3 w-10 shrink-0" />
      </div>
    </div>
  </div>

  <div v-else-if="shape === 'stats'" class="space-y-6">
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="n in 4" :key="n" class="card space-y-2">
        <span class="skeleton block h-3 w-1/2" />
        <span class="skeleton block h-7 w-2/3" />
      </div>
    </div>
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div v-for="n in 2" :key="n" class="card">
        <span class="skeleton block h-4 w-2/5 max-w-xs" />
        <div class="mt-5 flex h-40 items-end gap-1.5 border-b border-line sm:gap-2.5">
          <span v-for="(height, i) in bars" :key="i" class="skeleton min-w-0 flex-1 rounded-b-none" :style="{ height }" />
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="shape === 'cards'" class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div v-for="n in rows" :key="n" class="card flex items-center gap-4">
      <span class="skeleton h-14 w-14 shrink-0 rounded-full" />
      <span class="min-w-0 flex-1 space-y-2">
        <span class="skeleton block h-4" :style="{ width: rowWidth(n, 60, 30) }" />
        <span class="skeleton block h-3 w-2/5" />
      </span>
    </div>
  </div>

  <div v-else-if="shape === 'table'" class="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
    <div class="flex h-9 items-center gap-3 bg-slate-50 px-3">
      <span class="skeleton h-2.5 w-16" />
      <span class="ml-auto flex gap-4">
        <span v-for="c in 4" :key="c" class="skeleton h-2.5 w-5" :class="c > 2 ? 'hidden sm:block' : ''" />
      </span>
    </div>
    <div v-for="n in rows" :key="n" class="flex items-center gap-3 border-t border-line px-3 py-2.5">
      <span class="skeleton h-3 w-5 shrink-0" />
      <span class="skeleton h-5 w-5 shrink-0 rounded-full" />
      <span class="skeleton h-3.5" :style="{ width: rowWidth(n, 30, 25) }" />
      <span class="ml-auto flex shrink-0 gap-4">
        <span v-for="c in 4" :key="c" class="skeleton h-3 w-5" :class="c > 2 ? 'hidden sm:block' : ''" />
      </span>
    </div>
  </div>

  <div v-else-if="shape === 'list'" class="space-y-2">
    <div v-for="n in rows" :key="n" class="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-3 sm:px-4">
      <span class="skeleton h-9 w-9 shrink-0 rounded-full" />
      <span class="min-w-0 flex-1 space-y-1.5">
        <span class="skeleton block h-3.5" :style="{ width: rowWidth(n, 40, 40) }" />
        <span class="skeleton block h-2.5" :style="{ width: rowWidth(n + 2, 20, 25) }" />
      </span>
      <span class="skeleton h-5 w-12 shrink-0" />
    </div>
  </div>

  <div v-else-if="shape === 'matches'" class="divide-y divide-line">
    <div v-for="n in rows" :key="n" class="flex items-center gap-2 py-3 sm:gap-3">
      <span class="flex min-w-0 flex-1 items-center justify-end gap-2">
        <span class="skeleton h-3" :style="{ width: rowWidth(n, 35, 45) }" />
        <span class="skeleton h-6 w-6 shrink-0 rounded-full" />
      </span>
      <span class="skeleton h-5 w-11 shrink-0" />
      <span class="flex min-w-0 flex-1 items-center gap-2">
        <span class="skeleton h-6 w-6 shrink-0 rounded-full" />
        <span class="skeleton h-3" :style="{ width: rowWidth(n + 3, 35, 45) }" />
      </span>
    </div>
  </div>

  <div v-else-if="shape === 'chart'" class="flex h-40 items-end gap-1.5 border-b border-line sm:gap-2.5">
    <span v-for="(height, i) in bars" :key="i" class="skeleton min-w-0 flex-1 rounded-b-none" :style="{ height }" />
  </div>

  <div v-else class="space-y-2.5">
    <span v-for="n in rows" :key="n" class="skeleton block h-3" :style="{ width: rowWidth(n, 50, 45) }" />
  </div>
</template>
