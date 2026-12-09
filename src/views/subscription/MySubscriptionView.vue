<script setup lang="ts">
import { computed } from 'vue';
import { api } from '@/api';
import ClubSubscriptionPanel from '@/components/licensing/subscription/ClubSubscriptionPanel.vue';
import CoachSubscriptionPanel from '@/components/licensing/subscription/CoachSubscriptionPanel.vue';
import Alert from '@/components/ui/Alert.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { useAsync } from '@/composables/useAsync';
import { useBackFallback } from '@/composables/useBackFallback';
import { useAuthStore } from '@/stores/auth';

/**
 * «Mi suscripción», desde el menú de la cuenta: al club, todo lo que conlleva su licencia (licencias de técnico, vídeos
 * guardados, jugadas, equipos y quién ocupa cada licencia); al técnico, solo lo que le toca a él. Al jugador el router le
 * lleva a su perfil.
 */
const auth = useAuthStore();
const { data, loading, error } = useAsync(() => api.licensing.subscription(), { redirectOnError: false });

const subtitle = computed(() =>
  auth.isClub
    ? 'Todo lo que incluye la licencia de tu club: las licencias, los vídeos guardados, las jugadas y quién ocupa cada licencia de técnico.'
    : 'Lo que te toca de la licencia de tu club y tu licencia individual.',
);

useBackFallback(() =>
  auth.profileRoute ? { to: auth.profileRoute, label: 'Volver a mi perfil' } : { to: { name: 'home' }, label: 'Volver al inicio' },
);
</script>

<template>
  <div class="mx-auto max-w-medium">
    <PageHeader title="Mi suscripción" :subtitle="subtitle" />

    <Alert v-if="error && !data" kind="error">{{ error }}</Alert>
    <LoadingState v-else-if="loading && !data" label="Cargando tu suscripción" shape="page" />
    <template v-else-if="data">
      <ClubSubscriptionPanel v-if="data.club" :subscription="data.club" :catalog="data.catalog" />
      <CoachSubscriptionPanel v-else-if="data.coach" :subscription="data.coach" :catalog="data.catalog" />
    </template>
  </div>
</template>
