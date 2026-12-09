<script setup lang="ts">
import { computed, ref } from 'vue';
import StaffSeatsStepper from '@/components/licensing/StaffSeatsStepper.vue';
import { billedTeamsOf, priceOf, storageGb, subscriptionLabel, type LicenseAddOns } from '@/components/licensing/plans';
import type { LicensingCatalogDto } from '@/types/api';
import { billingIntervalLabels, billingIntervalSuffix } from '@/utils/format';
import { usePlanPricing } from './usePlanPricing';

/** «Calcula tu precio»: la licencia de club con los equipos, los técnicos y las ampliaciones que se quieran, al mes y al año. */
const props = defineProps<{ catalog: LicensingCatalogDto }>();

const { money, total, teamPrice, seatPrice } = usePlanPricing(() => props.catalog, 'Monthly');

const calcTeams = ref(1);
const calcSeats = ref(2);
const calcPacks = ref(0);
const calcExtraTeams = computed(() => billedTeamsOf(props.catalog, calcTeams.value));
const calcAddOns = computed<LicenseAddOns>(() => ({ teams: calcExtraTeams.value, staffSeats: calcSeats.value, storagePacks: calcPacks.value }));
</script>

<template>
  <section class="card mx-auto mt-10 max-w-4xl">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-lg font-bold text-slate-900">Calcula tu precio</h2>
        <p class="text-sm text-slate-500">La licencia de club con los equipos, los técnicos y el espacio de vídeo que quieras.</p>
      </div>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-slate-600">Equipos</span>
          <StaffSeatsStepper v-model="calcTeams" :min="1" :max="99" label="Equipos de la calculadora" minus-label="Quitar un equipo" plus-label="Añadir un equipo" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-slate-600">Técnicos</span>
          <StaffSeatsStepper v-model="calcSeats" :max="catalog.maxStaffSeats" label="Técnicos de la calculadora" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-slate-600">Ampliaciones de espacio</span>
          <StaffSeatsStepper
            v-model="calcPacks"
            :max="catalog.maxStoragePacks"
            label="Ampliaciones de espacio de la calculadora"
            minus-label="Quitar una ampliación"
            plus-label="Añadir una ampliación"
          />
        </div>
      </div>
    </div>
    <dl class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div v-for="billing in (['Monthly', 'Yearly'] as const)" :key="billing" class="rounded-xl border border-line bg-surface-2 px-4 py-3">
        <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ billingIntervalLabels[billing] }} · {{ subscriptionLabel({ teams: calcExtraTeams, staffSeats: calcSeats }) }}</dt>
        <dd class="mt-1 font-figures text-2xl font-extrabold text-slate-900">{{ money(total(calcAddOns, billing)) }}<span class="text-sm font-medium text-slate-500">{{ billingIntervalSuffix[billing] }}</span></dd>
        <dd class="text-xs text-slate-500">
          {{ money(priceOf(catalog.club, billing)) }} del club con su equipo<template v-if="calcExtraTeams > 0"> + {{ calcExtraTeams }} × {{ money(teamPrice(billing)) }} por equipo más</template><template v-if="calcSeats > 0"> + {{ calcSeats }} × {{ money(seatPrice(billing)) }} por técnico</template><template v-if="calcPacks > 0"> + {{ calcPacks }} × {{ money(priceOf(catalog.storagePack, billing)) }} de espacio</template>
        </dd>
        <dd class="text-xs text-slate-500">
          {{ storageGb(catalog, 0) }} GB de vídeo por equipo<template v-if="calcPacks > 0">, más {{ calcPacks * catalog.storagePackGb }} GB de ampliaciones para repartir entre ellos</template>
        </dd>
      </div>
    </dl>
  </section>
</template>
