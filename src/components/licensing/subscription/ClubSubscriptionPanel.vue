<script setup lang="ts">
import { shallowRef, watch } from 'vue';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import type { ClubSubscriptionDto } from '@/types/subscription';
import ClubHighlightsCard from './ClubHighlightsCard.vue';
import ClubLicenseSummary from './ClubLicenseSummary.vue';
import ClubStorageCard from './ClubStorageCard.vue';
import SubscriptionItemsCard from './SubscriptionItemsCard.vue';
import SubscriptionStaffCard from './SubscriptionStaffCard.vue';

/**
 * «Mi suscripción» del club: la licencia y su renovación, las licencias que tiene (club, técnicos y espacio), los vídeos
 * guardados, las jugadas destacadas que cubre y quién ocupa cada licencia de técnico en cada equipo. Cancelar o reactivar
 * la renovación devuelve la licencia nueva, que se pinta en todas las tarjetas sin volver a pedirlo todo.
 */
const props = defineProps<{ subscription: ClubSubscriptionDto; catalog: LicensingCatalogDto }>();

const license = shallowRef<ClubLicenseDto>(props.subscription.license);
watch(() => props.subscription.license, (next) => { license.value = next; });
</script>

<template>
  <div class="space-y-6">
    <ClubLicenseSummary v-model:license="license" :catalog="catalog" />
    <SubscriptionItemsCard :license="license" :catalog="catalog" />
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ClubStorageCard :storage="license.storage" />
      <ClubHighlightsCard :highlights="subscription.highlights" />
    </div>
    <SubscriptionStaffCard :license="license" :seats="subscription.seats" />
  </div>
</template>
