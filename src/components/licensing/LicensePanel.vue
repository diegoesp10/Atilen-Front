<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import StaffSeatsCounter from './StaffSeatsCounter.vue';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { billingIntervalLabels, formatStorage, licenseStatusLabels, licenseStatusTone, staffCountLabel, teamCountLabel } from '@/utils/format';
import { currentAddOns, subscriptionLabel } from './plans';
import { daysLabel, periodProgress, validityLabel } from './subscription/subscriptionView';

/**
 * La licencia del club en «Mi club», en corto: en qué estado está, cuánto le queda, el contador de técnicos nombrados
 * («4/10», cuántas plazas quedan y una casilla por plaza) y el espacio ocupado entre todos sus equipos (cada uno tiene el
 * suyo). Con `collapseKey`, se pliega y deja a la vista el estado y el contador. Todo lo demás (lo contratado, la renovación, los vídeos, las jugadas y quién ocupa cada licencia) está en
 * «Mi suscripción»; contratar o renovar, en /licencias.
 */
defineProps<{ collapseKey?: string | null }>();

const catalog = shallowRef<LicensingCatalogDto | null>(null);
const license = ref<ClubLicenseDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

onMounted(async () => {
  try {
    const status = await api.licensing.status();
    catalog.value = status.catalog;
    license.value = status.licenses[0] ?? null;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
});

const subscriptionLink = { name: 'my-subscription' };
const plansLink = { name: 'licenses' };

const plan = computed(() => {
  const l = license.value;
  if (!l) return '';
  return l.contracted
    ? `${subscriptionLabel(currentAddOns(l))} · ${billingIntervalLabels[l.interval!].toLowerCase()}`
    : `Prueba con ${staffCountLabel(l.staffLimit)} · sin contratar`;
});
const progress = computed(() => (license.value && catalog.value ? periodProgress(license.value, catalog.value) : 0));
// Equipos que ya no tienen sitio para más vídeos.
const fullTeams = computed(() => license.value?.storage.teams.filter((t) => t.full).length ?? 0);
const storageFill = computed(() => {
  const storage = license.value?.storage;
  return storage && storage.limitBytes > 0 ? Math.min(100, (storage.usedBytes / storage.limitBytes) * 100) : 0;
});
</script>

<template>
  <PanelCard title="Licencia del club" heading-id="club-license" :collapse-key="collapseKey">
    <template v-if="license" #collapsed>
      <span class="font-figures font-semibold text-slate-900">{{ license.staffInUse }}/{{ license.staffLimit }}</span> técnicos
    </template>
    <template v-if="license" #aside>
      <div class="flex items-center gap-2">
        <Badge v-if="catalog?.provider === 'mock'" tone="amber">Pagos simulados</Badge>
        <Badge :tone="licenseStatusTone[license.status]">{{ licenseStatusLabels[license.status] }}</Badge>
      </div>
    </template>

    <p v-if="license" class="mt-0.5 break-words text-sm text-slate-600">{{ plan }}</p>
    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
    <LoadingState v-else-if="loading" label="Comprobando la licencia" shape="lines" class="mt-4" />
    <template v-else-if="license">
      <Alert v-if="license.status === 'Expired'" kind="warning" class="mt-3">
        <strong>Licencia caducada:</strong> el cuerpo técnico y los jugadores de tus equipos no pueden ver sus datos hasta que la renueves.
      </Alert>

      <div class="mt-4">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
          <span class="text-slate-600">{{ validityLabel(license) }}</span>
          <span v-if="license.status !== 'Expired'" class="shrink-0 font-semibold text-slate-900">{{ daysLabel(license.daysLeft) }}</span>
        </div>
        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
          <div
            class="h-full rounded-full"
            :class="license.status === 'Expired' ? 'bg-danger' : license.daysLeft <= 7 && !license.renewsOn ? 'bg-warning' : 'bg-brand-500'"
            :style="{ width: `${progress}%` }"
          />
        </div>
      </div>

      <!-- Lo que se gasta: las plazas de técnico y el espacio de vídeo, a la par con sitio y uno encima de otro si no. -->
      <div class="@container mt-4">
        <div class="grid grid-cols-1 gap-3 @xl:grid-cols-2">
          <StaffSeatsCounter :used="license.staffInUse" :limit="license.staffLimit" />
          <div class="min-w-0 rounded-xl border border-line bg-surface-2/40 p-3" data-testid="video-storage">
            <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Icon icon="hard-drive" class="h-3.5 w-3.5" />Espacio de vídeo
            </p>
            <p class="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span class="font-figures text-3xl font-extrabold leading-none text-slate-900">
                {{ formatStorage(license.storage.usedBytes) }}<span class="text-xl text-slate-400">/{{ formatStorage(license.storage.limitBytes) }}</span>
              </span>
              <span class="text-sm" :class="fullTeams > 0 ? 'font-semibold text-danger' : 'text-slate-600'">
                entre {{ teamCountLabel(license.storage.teams.length) }}<template v-if="fullTeams > 0"> · {{ fullTeams === 1 ? '1 sin espacio' : `${fullTeams} sin espacio` }}</template>
              </span>
            </p>
            <div class="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
              <div class="h-full rounded-full" :class="fullTeams > 0 ? 'bg-danger' : 'bg-brand-500'" :style="{ width: `${storageFill}%` }" />
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <RouterLink v-if="license.status === 'Expired'" :to="plansLink" class="btn-primary btn-sm py-1.5">
          <Icon icon="credit-card" class="h-3.5 w-3.5" />Renovar licencia
        </RouterLink>
        <RouterLink v-else-if="!license.contracted" :to="plansLink" class="btn-primary btn-sm py-1.5">
          <Icon icon="star" class="h-3.5 w-3.5" />Contratar licencia
        </RouterLink>
        <RouterLink :to="subscriptionLink" class="btn-secondary btn-sm py-1.5">
          <Icon icon="shield-halved" class="h-3.5 w-3.5" />Mi suscripción
        </RouterLink>
      </div>
    </template>
  </PanelCard>
</template>
