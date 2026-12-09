<script setup lang="ts">
import type { LicensingCatalogDto } from '@/types/api';
import type { CoachSubscriptionDto } from '@/types/subscription';
import CoachClubCoverCard from './CoachClubCoverCard.vue';
import CoachHighlightsCard from './CoachHighlightsCard.vue';
import CoachIndividualCard from './CoachIndividualCard.vue';

/**
 * «Mi suscripción» del técnico: solo lo que le toca a él. La licencia de cada club que le cubre (hasta cuándo, sus equipos
 * con su nombramiento y el espacio de vídeo), sus jugadas destacadas y su licencia individual. Nada de lo que paga el club
 * ni del resto de su cuerpo técnico: la API ya no lo manda.
 */
defineProps<{ subscription: CoachSubscriptionDto; catalog: LicensingCatalogDto }>();
</script>

<template>
  <div class="space-y-6">
    <CoachClubCoverCard v-for="cover in subscription.clubs" :key="cover.clubId" :cover="cover" />
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <CoachIndividualCard :license="subscription.individual" :catalog="catalog" />
      <CoachHighlightsCard :quota="subscription.highlights" />
    </div>
  </div>
</template>
