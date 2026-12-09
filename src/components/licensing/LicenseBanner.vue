<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';
import { useAuthStore } from '@/stores/auth';
import type { ClubLicenseDto, LicensingStatusDto } from '@/types/api';
import { formatPrice, individualLicenseLabels } from '@/utils/format';

/**
 * Banda bajo la cabecera cuando la licencia de algún club de la cuenta ha caducado: lo privado deja de abrirse, así que
 * hay que renovarla ya y se queda a la vista. El club puede pagar desde aquí; técnicos y jugadores saben a quién pedirlo.
 * Al jugador o al entrenador sin club, lo mismo con su licencia individual, que contrata él. Que la prueba está a punto
 * de acabar ya no va aquí, sino en la campanita: al dueño de la licencia le avisa el servidor y a los técnicos y
 * jugadores del club, el aviso de la cuenta (stores/accountNotices.ts).
 */
const auth = useAuthStore();
const route = useRoute();
const status = shallowRef<LicensingStatusDto | null>(null);

async function load() {
  try {
    status.value = await api.licensing.status();
  } catch { /* sin estado de licencia no se enseña banda */ }
}

// Valores sueltos, no un array: un array nuevo en cada lectura dispararía la petición cada vez que se refresca la cuenta.
watch(
  [() => auth.isAuthenticated, () => auth.account?.type, () => auth.isIndependent],
  async ([authenticated]) => {
    status.value = null;
    if (authenticated) await load();
  },
  { immediate: true },
);
// Al cambiar de página se vuelve a mirar (la petición va con caché de medio minuto, y cualquier pago o cambio la
// renueva): tras pagar, la banda desaparece sin recargar.
watch(() => route.name, () => {
  if (auth.isAuthenticated && status.value) void load();
});

// La individual solo cuenta mientras no le cubre la de un club.
const individual = computed(() => {
  const own = status.value?.individual;
  return own && !own.coveredByClub ? own : null;
});
const individualExpired = computed(() => individual.value?.status === 'Expired');
const individualLabel = computed(() => (individual.value && individual.value.holder !== 'Club' ? individualLicenseLabels[individual.value.holder].toLowerCase() : ''));
const individualPrice = computed(() => (individual.value ? `${formatPrice(individual.value.price.monthlyPriceCents)}/mes` : ''));

const expired = computed(() => status.value?.licenses.filter((l) => l.status === 'Expired') ?? []);
// El club ya sabe que es suyo; a técnicos y jugadores se les dice de qué club y equipo.
const names = (list: ClubLicenseDto[]) =>
  auth.isClub ? 'tus equipos' : list.map((l) => `${l.clubName} (${l.teams.map((t) => t.teamName).join(', ')})`).join(', ');
</script>

<template>
  <div v-if="individualExpired" class="border-b border-danger-line bg-danger-soft" role="status">
    <div class="mx-auto flex w-full max-w-page flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-danger-strong sm:px-6 lg:px-10">
      <Icon icon="lock" class="h-3.5 w-3.5" />
      <span>
        <strong>Sin licencia vigente:</strong> tu {{ individualLabel }} ha caducado. Lo que tenías se conserva, pero tus
        herramientas propias no se abren hasta que la renueves. Los pases y lo de cualquier cuenta siguen igual.
      </span>
      <RouterLink :to="{ name: 'licenses' }" class="font-semibold underline">Renovar · {{ individualPrice }}</RouterLink>
    </div>
  </div>
  <div v-else-if="expired.length" class="border-b border-danger-line bg-danger-soft" role="status">
    <div class="mx-auto flex w-full max-w-page flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-danger-strong sm:px-6 lg:px-10">
      <Icon icon="lock" class="h-3.5 w-3.5" />
      <span>
        <strong>Sin licencia vigente:</strong> {{ names(expired) }}. Los datos se conservan, pero
        <template v-if="auth.isClub">la plantilla, el cuerpo técnico y los jugadores no pueden verlos hasta que la renueves.</template>
        <template v-else>no podrás verlos hasta que tu club renueve la licencia.</template>
      </span>
      <RouterLink v-if="auth.isClub" :to="{ name: 'licenses' }" class="font-semibold underline">Renovar licencia</RouterLink>
    </div>
  </div>
</template>
