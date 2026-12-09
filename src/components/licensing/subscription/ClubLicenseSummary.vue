<script setup lang="ts">
import { computed, ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { useAlertsStore } from '@/stores/alerts';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { billingIntervalLabels, formatDate, formatPrice, licenseStatusLabels, licenseStatusTone, staffCountLabel } from '@/utils/format';
import { isSubscribed, subscriptionLabel } from '../plans';
import { confirmResumeRenewal } from '../resumeRenewal';
import { daysLabel, periodProgress, theoreticalTeamsLabel, validityLabel } from './subscriptionView';

/**
 * La cabecera de «Mi suscripción» del club: su licencia (en prueba, vigente o caducada), qué tiene contratado, el tiempo
 * que queda, el próximo cobro y la renovación, con lo que se puede hacer desde aquí (contratar, renovar, cancelar o
 * reactivar la renovación). Lo que se cambia en la licencia sube con `update:license`.
 */
const props = defineProps<{ license: ClubLicenseDto; catalog: LicensingCatalogDto }>();
const emit = defineEmits<{ 'update:license': [license: ClubLicenseDto] }>();

const plansLink = { name: 'licenses' };
const busy = ref(false);
const error = ref<string | null>(null);
const alerts = useAlertsStore();

const progress = computed(() => periodProgress(props.license, props.catalog));
const plan = computed(() =>
  props.license.contracted
    ? `${subscriptionLabel(props.license.staffSeats, props.license.storage.packs)} · ${billingIntervalLabels[props.license.interval!].toLowerCase()}`
    : `Prueba con ${staffCountLabel(props.license.staffLimit)} · sin contratar`,
);
const money = (cents: number) => formatPrice(cents, props.catalog.currency);
const nextChange = computed(() => {
  const l = props.license;
  if (l.nextStaffSeats === null && l.storage.nextPacks === null && !l.nextInterval) return null;
  const interval = l.nextInterval ?? l.interval;
  return `En la renovación pasa a ${subscriptionLabel(l.nextStaffSeats ?? l.staffSeats, l.storage.nextPacks ?? l.storage.packs)}${interval ? ` ${billingIntervalLabels[interval].toLowerCase()}` : ''}.`;
});

async function cancelRenewal() {
  const ok = await confirmDialog({
    title: 'Cancelar la renovación',
    message: `La licencia de ${props.license.clubName} no se renovará. Mantiene el acceso hasta el ${formatDate(props.license.validUntil)}; después, el cuerpo técnico y los jugadores de todos sus equipos dejarán de ver sus datos privados (no se borran) hasta que vuelvas a contratar.`,
    confirmLabel: 'Cancelar renovación',
    cancelLabel: 'Mantener',
    danger: true,
  });
  if (ok) await act(() => api.licensing.cancelRenewal());
}

async function resumeRenewal() {
  if (await confirmResumeRenewal(props.license, props.catalog)) await act(() => api.licensing.resumeRenewal());
}

// Cancelar o reactivar crea o resuelve los avisos de caducidad de la campanita.
async function act(call: () => Promise<ClubLicenseDto>) {
  busy.value = true;
  error.value = null;
  try {
    emit('update:license', await call());
    void alerts.load();
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="card" aria-labelledby="subscription-license">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-1">
          <h2 id="subscription-license" class="font-semibold text-slate-900">Licencia del club</h2>
          <InfoTip label="Qué cubre la licencia del club">
            La licencia de club cubre el primer equipo y todos sus filiales: el club lleva la taquilla, los pases y los nombramientos y
            consulta todo lo de sus plantillas. Las licencias de técnico dan cuenta propia al cuerpo técnico de cualquiera de tus equipos,
            que es quien lleva las plantillas. Sin licencia vigente, los datos privados de tus equipos y la taquilla se conservan, pero no
            se pueden ver hasta renovarla.
          </InfoTip>
        </div>
        <p class="mt-0.5 break-words text-sm text-slate-600">{{ plan }}</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge v-if="catalog.provider === 'mock'" tone="amber">Pagos simulados</Badge>
        <Badge :tone="licenseStatusTone[license.status]">{{ licenseStatusLabels[license.status] }}</Badge>
      </div>
    </div>

    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
    <Alert v-else-if="license.status === 'Expired'" kind="warning" class="mt-3">
      <strong>Licencia caducada:</strong> el cuerpo técnico y los jugadores de tus equipos no pueden ver sus datos hasta que la renueves.
    </Alert>

    <!-- Tiempo que queda del periodo (prueba o lo pagado) -->
    <div class="mt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
        <span class="text-slate-600">{{ validityLabel(license) }}</span>
        <span v-if="license.status !== 'Expired'" class="shrink-0 font-semibold text-slate-900">{{ daysLabel(license.daysLeft) }}</span>
      </div>
      <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
        <div
          class="h-full rounded-full"
          :class="license.status === 'Expired' ? 'bg-danger' : license.daysLeft <= 7 && !license.renewsOn ? 'bg-warning' : 'bg-brand-500'"
          :style="{ width: `${progress}%` }"
        />
      </div>
    </div>

    <ul class="mt-4 space-y-1.5 text-sm text-slate-600">
      <!-- Para cuántos técnicos es la licencia, en todos los equipos del club. -->
      <li class="flex items-start gap-2">
        <Icon icon="user-group" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span v-if="license.staffLimit > 0">
          Licencia para <strong class="text-slate-900">{{ staffCountLabel(license.staffLimit) }}</strong> en todos tus equipos: en teoría,
          {{ theoreticalTeamsLabel(license.staffLimit) }}.
        </span>
        <span v-else>Sin licencias de técnico: el cuerpo técnico de tus equipos no tiene cuenta propia.</span>
      </li>
      <li v-if="license.renewsOn && license.status !== 'Expired'" class="flex items-start gap-2">
        <Icon icon="credit-card" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>Próximo cobro: <strong class="text-slate-900">{{ money(license.renewalPriceCents ?? 0) }}</strong> el {{ formatDate(license.renewsOn) }}</span>
      </li>
      <li v-else-if="license.contracted && license.status !== 'Expired'" class="flex items-start gap-2">
        <Icon icon="circle-info" class="mt-1 h-3.5 w-3.5 shrink-0 text-warning" />
        <span>No se renueva: el acceso acaba el {{ formatDate(license.validUntil) }}.</span>
      </li>
      <li v-else-if="license.status === 'Trial'" class="flex items-start gap-2">
        <Icon icon="circle-info" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>Contrata la licencia antes del {{ formatDate(license.trialEndsOn) }}: no se cobra nada hasta que acabe la prueba.</span>
      </li>
      <li v-if="nextChange" class="flex items-start gap-2">
        <Icon icon="calendar-check" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{{ nextChange }}</span>
      </li>
    </ul>

    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
      <RouterLink v-if="license.status === 'Expired'" :to="plansLink" class="btn-primary btn-sm py-1.5">
        <Icon icon="credit-card" class="h-3.5 w-3.5" />Renovar licencia
      </RouterLink>
      <RouterLink v-else-if="!license.contracted" :to="plansLink" class="btn-primary btn-sm py-1.5">
        <Icon icon="star" class="h-3.5 w-3.5" />Contratar licencia
      </RouterLink>
      <RouterLink v-else :to="plansLink" class="btn-secondary btn-sm py-1.5">
        <Icon icon="user-group" class="h-3.5 w-3.5" />Técnicos y facturación
      </RouterLink>
      <button
        v-if="isSubscribed(license)"
        v-busy="busy"
        type="button"
        class="btn-ghost btn-sm py-1.5"
        :disabled="busy"
        @click="cancelRenewal"
      >Cancelar renovación</button>
      <button
        v-else-if="license.contracted && !license.autoRenew && license.status !== 'Expired'"
        v-busy="busy"
        type="button"
        class="btn-ghost btn-sm py-1.5"
        :disabled="busy"
        @click="resumeRenewal"
      ><Icon icon="rotate-right" class="h-3 w-3" />Reactivar renovación</button>
    </div>
  </section>
</template>
