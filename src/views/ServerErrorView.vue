<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import ErrorPage from '@/components/ui/ErrorPage.vue';
import { useAppStatusStore } from '@/stores/appStatus';

/** El servidor no responde (sin conexión) o ha fallado (5xx). `?status=` distingue el caso; `?from=` permite reintentar. */
const route = useRoute();
const status = computed(() => (typeof route.query.status === 'string' ? route.query.status : '503'));
const offline = computed(() => status.value === '0' || status.value === '503');

// La API puede no responder porque se está publicando una versión nueva: si es eso, se pasa a «Actualizando», que no es
// un error (router/updatingGuard.ts).
onMounted(() => void useAppStatusStore().check());
</script>

<template>
  <ErrorPage
    :code="offline ? '503' : status"
    :title="offline ? 'Atilen no responde' : 'Algo ha fallado en el servidor'"
    :message="offline ? 'No hemos podido contactar con el servidor de Atilen. Puede estar arrancando o en mantenimiento; inténtalo de nuevo en un momento.' : 'El servidor ha devuelto un error inesperado. Ya queda registrado; vuelve a intentarlo en unos instantes.'"
    retry
  />
</template>
