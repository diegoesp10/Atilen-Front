<script setup lang="ts">
import { computed } from 'vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { ClubStorageDto } from '@/types/api';
import TeamStorageItem from '../TeamStorageItem.vue';

/**
 * El espacio de vídeo de los equipos del club en «Mi suscripción»: cada equipo tiene el suyo (lo que incluye cada equipo
 * más sus ampliaciones; lo contratado sale en «Tus licencias»), con el detalle de cada partido y las ampliaciones en
 * /club/espacio.
 */
const props = defineProps<{ storage: ClubStorageDto }>();

const storageLink = { name: 'club-storage' };
const fullTeams = computed(() => props.storage.teams.filter((t) => t.full));
</script>

<template>
  <section class="card flex flex-col" aria-labelledby="subscription-storage">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div class="flex items-center gap-1">
        <h2 id="subscription-storage" class="font-semibold text-slate-900">Vídeos guardados</h2>
        <InfoTip label="Cómo se cuenta el espacio de vídeo">
          Cada equipo tiene el suyo: cuentan los vídeos de sus partidos, las jugadas destacadas recortadas de ellos y lo que reservan
          sus subidas en curso. Al 80 % y al 95 % te avisamos en la campanita; lleno, ese equipo no sube más vídeos hasta borrar
          alguno o ampliar su espacio.
        </InfoTip>
      </div>
      <RouterLink :to="storageLink" class="tap-target text-sm font-medium text-accent-400 hover:underline">Qué ocupa cada partido</RouterLink>
    </div>
    <ul class="mt-4 space-y-2">
      <li v-for="team in storage.teams" :key="team.teamId">
        <TeamStorageItem :team="team" />
      </li>
    </ul>
    <p v-if="fullTeams.length" class="mt-3 text-sm text-danger">
      {{ fullTeams.length === 1 ? `A ${fullTeams[0].teamName} no le caben más vídeos` : 'Hay equipos a los que no les caben más vídeos' }}: borrad
      alguno que ya no necesitéis o
      <RouterLink :to="storageLink" class="font-medium underline-offset-2 hover:underline">amplía su espacio</RouterLink>.
    </p>
  </section>
</template>
