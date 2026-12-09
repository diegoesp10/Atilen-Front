<script setup lang="ts">
import InfoTip from '@/components/ui/InfoTip.vue';
import type { ClubStorageDto } from '@/types/api';
import StorageMeter from '../StorageMeter.vue';

/**
 * El espacio de vídeo del club en «Mi suscripción»: lo que ocupan los vídeos de todos sus equipos contra lo que incluye
 * la licencia más las ampliaciones (lo contratado sale en «Tus licencias»), con el detalle de cada partido en /club/espacio.
 */
defineProps<{ storage: ClubStorageDto }>();

const storageLink = { name: 'club-storage' };
</script>

<template>
  <section class="card flex flex-col" aria-labelledby="subscription-storage">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div class="flex items-center gap-1">
        <h2 id="subscription-storage" class="font-semibold text-slate-900">Vídeos guardados</h2>
        <InfoTip label="Cómo se cuenta el espacio de vídeo">
          Lo comparten todos tus equipos: cuentan los vídeos de los partidos, las jugadas destacadas recortadas de ellos y lo que
          reservan las subidas en curso. Al 80 % y al 95 % te avisamos en la campanita; lleno, no se suben más vídeos hasta borrar
          alguno o ampliar el espacio.
        </InfoTip>
      </div>
      <RouterLink :to="storageLink" class="text-sm font-medium text-accent-400 hover:underline">Qué ocupa cada partido</RouterLink>
    </div>
    <StorageMeter :storage="storage" class="mt-4" />
    <p v-if="storage.full" class="mt-3 text-sm text-danger">
      No caben más vídeos: borrad alguno que ya no necesitéis o
      <RouterLink :to="storageLink" class="font-medium underline-offset-2 hover:underline">amplía el espacio</RouterLink>.
    </p>
  </section>
</template>
