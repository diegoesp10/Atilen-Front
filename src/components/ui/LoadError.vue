<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';

// Una parte de la página que no se ha podido cargar: lo dice (nunca un vacío que parezca «no hay nada») y deja volver a
// intentarlo sin recargar la página. Las páginas enteras que no cargan van a ErrorPage (useAsync); esto es para una
// tarjeta, una lista o un panel dentro de una página que sí ha cargado.
withDefaults(defineProps<{ message?: string | null; onRetry?: () => void }>(), {
  message: null,
  onRetry: undefined,
});
</script>

<template>
  <Alert kind="error">
    <span class="mr-1">{{ message || 'No se ha podido cargar.' }}</span>
    <button v-if="onRetry" type="button" class="btn-ghost btn-sm px-2 py-0.5" @click="onRetry()">Volver a intentarlo</button>
  </Alert>
</template>
