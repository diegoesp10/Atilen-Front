<script setup lang="ts">
import { computed } from 'vue';

// Un correo entero: si no cabe en la línea, baja tras la arroba o un punto y no a media palabra (salvo un trozo más largo
// que la propia línea).
const props = defineProps<{ email: string }>();
const pieces = computed(() => props.email.match(/[^@.]*[@.]|[^@.]+/g) ?? []);
</script>

<template>
  <span class="[overflow-wrap:anywhere]"><template v-for="(piece, index) in pieces" :key="index"><wbr v-if="index > 0" />{{ piece }}</template></span>
</template>
