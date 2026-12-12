<script setup lang="ts">
import { outcomeLabels, resultStyle, type Result } from './matchResult';

/**
 * El resultado de un partido jugado, como en un marcador de la tele: la letra (V, E o D) en su color y, al lado, los goles.
 * `score` ya escrito («2-1»); quien lo usa decide de qué lado.
 */
defineProps<{ outcome: Result; score: string; size?: 'xs' | 'sm' }>();
</script>

<template>
  <span class="slant inline-flex shrink-0 items-stretch font-figures text-2xs font-bold leading-none tabular-nums">
    <span class="grid place-items-center" :class="[resultStyle[outcome].solid, size === 'xs' ? 'pl-2 pr-1.5' : 'pl-2.5 pr-2']" aria-hidden="true">{{ outcomeLabels[outcome] }}</span>
    <span class="grid place-items-center bg-neutral-solid py-[0.1875rem] text-white" :class="size === 'xs' ? 'pl-1.5 pr-2' : 'pl-2 pr-2.5'">
      <span><span class="sr-only">{{ `${resultStyle[outcome].label} ` }}</span>{{ score }}</span>
    </span>
  </span>
</template>
