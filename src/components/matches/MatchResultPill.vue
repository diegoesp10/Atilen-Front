<script setup lang="ts">
import { computed } from 'vue';
import type { MatchDto } from '@/types/api';
import { outcomeFor, resultText, scoreOf } from './matchResult';
import ResultTag from './ResultTag.vue';

// Resultado de un partido jugado para un equipo: la letra (V, E o D) en el color del resultado y el marcador al lado.
// No pinta nada si el partido aún no tiene resultado.
const props = withDefaults(defineProps<{ match: MatchDto; teamId: string; size?: 'xs' | 'sm' }>(), { size: 'sm' });

const outcome = computed(() => outcomeFor(props.match, props.teamId));
const score = computed(() => scoreOf(props.match));
</script>

<template>
  <ResultTag v-if="outcome && score" :outcome="outcome" :score="score" :size="size" :title="resultText(match, teamId) ?? undefined" />
</template>
