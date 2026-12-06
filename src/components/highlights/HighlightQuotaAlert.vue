<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';
import type { HighlightQuotaView } from '@/components/highlights/highlights';

/** Por qué no se puede guardar otra jugada y, si se arregla con la licencia del jugador, el enlace para activarla. */
defineProps<{ blocked: NonNullable<HighlightQuotaView['blocked']> }>();

const licenses = { name: 'licenses' };
</script>

<template>
  <Alert kind="warning">
    {{ blocked.message }}
    <RouterLink v-if="blocked.license" :to="licenses" class="font-medium underline">Ver tu licencia</RouterLink>
  </Alert>
</template>
