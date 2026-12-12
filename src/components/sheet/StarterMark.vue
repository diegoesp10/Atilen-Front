<script setup lang="ts">
import CountTag from '@/components/ui/CountTag.vue';

// Titular o suplente en una línea de acta, con los colores del acta pública: verde campo el titular, gris el que entró
// desde el banquillo. Quien no jugó no lleva marca.
const props = withDefaults(defineProps<{ started: boolean; played?: boolean }>(), { played: true });
</script>

<template>
  <CountTag v-if="props.started" tone="starter" title="Titular" aria-label="Titular">T</CountTag>
  <CountTag v-else-if="props.played" tone="slate" title="Suplente: entró desde el banquillo" aria-label="Suplente">S</CountTag>
</template>
