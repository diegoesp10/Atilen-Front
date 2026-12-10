<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';
import { formatKickoff } from '@/utils/format';

/**
 * El acta interna en este móvil para abrirla sin conexión: si la página se ha abierto con la copia (no hay conexión), qué
 * se está viendo; si se ha preparado para el campo, desde cuándo y cómo quitarla; y cómo ha ido al prepararla.
 */
defineProps<{
  offlineSince: string | null;
  preparedAt: string | null;
  result: 'ready' | 'failed' | null;
}>();
const emit = defineEmits<{ forget: [] }>();
</script>

<template>
  <Alert v-if="offlineSince" kind="warning" class="mb-3">
    <strong>Sin conexión:</strong> es el acta tal como estaba en este móvil el {{ formatKickoff(offlineSince) }}. Puedes seguir
    apuntando y pulsar «Guardar acta»: se enviará sola en cuanto haya cobertura.
  </Alert>
  <Alert v-else-if="result === 'failed'" kind="error" class="mb-3">
    No se ha podido preparar para el campo: hace falta conexión y que el navegador deje guardar datos (en una ventana privada
    no deja). Vuelve a intentarlo con cobertura.
  </Alert>
  <Alert v-else-if="result === 'ready'" kind="success" class="mb-3">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p>
        <strong>Lista para el campo:</strong> en este móvil, con esta cuenta, el acta se abre aunque no haya conexión (desde la app
        instalada o desde esta misma dirección). Lo que apuntes sin cobertura se envía solo al recuperarla.
      </p>
      <button type="button" class="btn-ghost btn-sm" @click="emit('forget')">Quitar del móvil</button>
    </div>
  </Alert>
  <p v-else-if="preparedAt" class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
    <span><Icon icon="mobile-screen-button" class="mr-1.5" />Preparada para el campo: en este móvil se abre sin conexión (copia del {{ formatKickoff(preparedAt) }}).</span>
    <button type="button" class="font-medium text-slate-600 underline hover:no-underline pointer-coarse:min-h-tap" @click="emit('forget')">Quitar del móvil</button>
  </p>
</template>
