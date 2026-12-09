<script setup lang="ts">
import { computed } from 'vue';
import Modal from '@/components/ui/Modal.vue';
import StaffSeatsStepper from '@/components/licensing/StaffSeatsStepper.vue';
import { billedTeamsOf, firstChargeOn, type LicenseAddOns } from '@/components/licensing/plans';
import type { BillingInterval, ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { billingIntervalLabels, billingIntervalSuffix, formatDate, staffCountLabel, storagePacksLabel, teamCountLabel } from '@/utils/format';
import { usePlanPricing } from './usePlanPricing';

/**
 * El resumen antes de ir a la pasarela al contratar la licencia de club: la facturación, sus equipos (el primero va con
 * la licencia y cada uno más, aparte), las licencias de técnico que se quieran ya, el espacio y lo que se paga hoy y después.
 */
const props = defineProps<{ open: boolean; license: ClubLicenseDto | null; catalog: LicensingCatalogDto | null; busy: boolean }>();
const emit = defineEmits<{ close: []; confirm: [] }>();
const interval = defineModel<BillingInterval>('interval', { required: true });
const checkoutSeats = defineModel<number>('seats', { required: true });

const { money, total, teamPrice, seatPrice } = usePlanPricing(() => props.catalog, interval);

const chargeToday = computed(() => !!props.license && props.license.status === 'Expired');
// Las ampliaciones ya pagadas pasan a la suscripción nueva mientras el periodo siga en marcha (la API hace la misma cuenta).
const carriedPacks = computed(() => (props.license && props.license.contracted && props.license.status !== 'Expired' ? props.license.storage.packs : 0));
// Se contrata con todos los equipos del club: el primero va con la licencia y cada uno de más, aparte.
const clubTeams = computed(() => props.license?.teams.length ?? 0);
const checkoutAddOns = computed<LicenseAddOns>(() => ({
  staffSeats: checkoutSeats.value,
  teams: props.catalog ? billedTeamsOf(props.catalog, clubTeams.value) : 0,
  storagePacks: carriedPacks.value,
}));
</script>

<template>
  <Modal :open="open && license !== null && catalog !== null" size="md" title="Contratar la licencia de club" @close="emit('close')">
    <template v-if="license && catalog">
      <p class="text-sm text-slate-500">
        Para <strong class="text-slate-800">{{ license.clubName }}</strong> y {{ license.teams.length === 1 ? 'su equipo' : `sus ${license.teams.length} equipos` }}, con
        todas las herramientas para el club. El primer equipo va con la licencia y cada uno más, aparte; todos con su espacio de vídeo.
      </p>

      <div class="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Facturación">
        <button
          v-for="option in (['Monthly', 'Yearly'] as const)"
          :key="option"
          type="button"
          role="radio"
          :aria-checked="interval === option"
          class="rounded-xl border p-3 text-left transition"
          :class="interval === option ? 'border-brand-500 bg-brand-500/10 ring-2 ring-brand-500/30' : 'border-line hover:border-brand-400'"
          @click="interval = option"
        >
          <span class="block text-xs font-semibold uppercase tracking-wide text-slate-500">{{ billingIntervalLabels[option] }}</span>
          <span class="mt-1 block font-figures text-xl font-extrabold text-slate-900">{{ money(total(checkoutAddOns, option)) }}<span class="text-sm font-medium text-slate-500">{{ billingIntervalSuffix[option] }}</span></span>
        </button>
      </div>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
        <div class="min-w-0">
          <p class="font-semibold text-slate-900">{{ teamCountLabel(clubTeams) }}</p>
          <p class="text-xs text-slate-500">
            El primero va con la licencia<template v-if="checkoutAddOns.teams > 0">; cada uno más, {{ money(teamPrice()) }}{{ billingIntervalSuffix[interval] }}</template>. Para
            añadir o quitar equipos, ve a tu club.
          </p>
        </div>
        <span class="shrink-0 font-figures text-sm font-semibold text-slate-800">{{ money(checkoutAddOns.teams * teamPrice()) }}{{ billingIntervalSuffix[interval] }}</span>
      </div>

      <div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
        <div class="min-w-0">
          <p class="font-semibold text-slate-900">Licencias de técnico</p>
          <p class="text-xs text-slate-500">
            {{ money(seatPrice()) }}{{ billingIntervalSuffix[interval] }} cada una.
            <template v-if="license.staffInUse > 0">Tienes {{ staffCountLabel(license.staffInUse) }} {{ license.staffInUse === 1 ? 'nombrado' : 'nombrados' }}: no puedes bajar de ahí.</template>
            <template v-else>Puedes contratar solo el club y añadirlas después; sin técnicos, las plantillas solo se consultan.</template>
          </p>
        </div>
        <StaffSeatsStepper v-model="checkoutSeats" :min="license.staffInUse" :max="catalog.maxStaffSeats" />
      </div>

      <p class="mt-3 flex gap-2 rounded-xl border border-line px-4 py-3 text-xs text-slate-500">
        <Icon icon="hard-drive" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
        <span v-if="carriedPacks > 0">
          Con {{ catalog.includedStorageGb }} GB de espacio de vídeo por equipo y las {{ storagePacksLabel(carriedPacks) }} que ya tenían tus equipos.
        </span>
        <span v-else>Con {{ catalog.includedStorageGb }} GB de espacio de vídeo por equipo; el de cada uno lo puedes ampliar cuando quieras.</span>
      </p>

      <dl class="mt-5 divide-y divide-line rounded-xl border border-line bg-surface-2 text-sm">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5">
          <dt class="text-slate-500">Hoy pagas</dt>
          <dd class="font-figures text-lg font-extrabold text-slate-900">{{ chargeToday ? money(total(checkoutAddOns)) : money(0) }}</dd>
        </div>
        <div class="flex items-center justify-between gap-3 px-4 py-2.5">
          <dt class="text-slate-500">{{ chargeToday ? 'Siguiente cobro' : 'Primer cobro' }}</dt>
          <dd class="text-right text-slate-800">
            <template v-if="chargeToday">{{ money(total(checkoutAddOns)) }} {{ interval === 'Yearly' ? 'dentro de un año' : 'dentro de un mes' }}</template>
            <template v-else>{{ money(total(checkoutAddOns)) }} el {{ formatDate(firstChargeOn(license)) }}</template>
          </dd>
        </div>
        <div class="flex items-center justify-between gap-3 px-4 py-2.5">
          <dt class="text-slate-500">Renovación</dt>
          <dd class="text-right text-slate-800">Automática, {{ interval === 'Yearly' ? 'cada año' : 'cada mes' }}</dd>
        </div>
      </dl>

      <p class="mt-4 flex gap-2 text-xs leading-relaxed text-slate-500">
        <Icon icon="circle-info" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
        <span>
          <template v-if="!chargeToday">No pierdes días: lo que te queda de {{ license.status === 'Trial' ? 'prueba' : 'licencia' }} se mantiene y el cobro empieza al acabar. </template>
          Sin permanencia: cancela la renovación cuando quieras y conservas el acceso hasta el final de lo pagado. IVA incluido.
        </span>
      </p>
    </template>
    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button type="button" class="btn-ghost" @click="emit('close')">Cancelar</button>
        <button type="button" class="btn-primary" v-busy="busy" :disabled="busy" @click="emit('confirm')">
          <Icon icon="lock" class="h-3.5 w-3.5" />Continuar al pago
        </button>
      </div>
    </template>
  </Modal>
</template>
