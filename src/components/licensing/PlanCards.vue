<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import IconTag from '@/components/ui/IconTag.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import type { BillingInterval, LicenseItem, LicensingCatalogDto } from '@/types/api';
import { formatPrice } from '@/utils/format';
import { clubFeatures, clubHighlightsFeature, freeMonths, priceOf, staffFeatures } from './plans';

/**
 * Tarjetas de precios con el selector mensual/anual: la licencia de club (con lo que cuesta aparte cada equipo) y las
 * licencias de técnico. La acción de cada tarjeta (contratar, añadir técnicos, registrarse…) la pone quien la usa en el
 * slot «action».
 */
const props = defineProps<{ catalog: LicensingCatalogDto }>();
const interval = defineModel<BillingInterval>('interval', { default: 'Monthly' });

const currency = computed(() => props.catalog.currency);
const maxFree = computed(() => Math.max(0, freeMonths(props.catalog.club), freeMonths(props.catalog.staffSeat)));
const monthlyEquivalent = (cents: number) => formatPrice(Math.round(cents / 12), currency.value);
const freeText = (months: number) => `${months} ${months === 1 ? 'mes' : 'meses'} gratis`;
const billingOptions = computed<ChoiceOption<BillingInterval>[]>(() => [
  { value: 'Monthly', label: 'Mensual' },
  { value: 'Yearly', label: 'Anual', badge: maxFree.value > 0 ? freeText(maxFree.value) : undefined },
]);

const cards = computed(() => [
  {
    item: 'Club' as LicenseItem,
    title: 'Licencia de club',
    tagline: 'La gestión del club y la consulta de sus plantillas',
    price: props.catalog.club,
    prefix: '',
    unit: '',
    features: [...clubFeatures, clubHighlightsFeature(props.catalog)],
    extra: `Con ${props.catalog.includedTeams === 1 ? 'un equipo' : `${props.catalog.includedTeams} equipos`} y ${props.catalog.includedStorageGb} GB de vídeo. + ${formatPrice(priceOf(props.catalog.team, interval.value), currency.value)}${interval.value === 'Yearly' ? '/año' : '/mes'} por cada equipo más, con sus ${props.catalog.includedStorageGb} GB`,
    note: 'Las plantillas las lleva el cuerpo técnico',
    noteDetail: `Durante la prueba incluye ${props.catalog.trialStaffSeats === 1 ? '1 técnico' : `${props.catalog.trialStaffSeats} técnicos`}.`,
  },
  {
    item: 'StaffSeat' as LicenseItem,
    title: 'Licencias de técnico',
    tagline: 'Cuentas para el cuerpo técnico, cuando las necesites',
    price: props.catalog.staffSeat,
    prefix: '+',
    unit: ' por técnico',
    features: staffFeatures,
    extra: '',
    note: 'Se añaden con la licencia de club',
    noteDetail: `Hasta ${props.catalog.maxStaffSeats} técnicos por club.`,
  },
]);
</script>

<template>
  <div>
    <div class="flex justify-center">
      <ChoiceToggle v-model="interval" :options="billingOptions" label="Facturación" />
    </div>

    <div class="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
      <article
        v-for="card in cards"
        :key="card.item"
        class="relative flex flex-col rounded-2xl border bg-surface p-6 shadow-card"
        :class="card.item === 'Club' ? 'border-brand-500/60 ring-1 ring-brand-500/30' : 'border-line'"
      >
        <Badge v-if="card.item === 'Club'" tone="blue" class="absolute -top-2.5 left-6">Lo primero que contratas</Badge>

        <div>
          <!-- h2: las tarjetas cuelgan directamente del título de la página. -->
          <h2 class="text-xl font-bold text-slate-900">{{ card.title }}</h2>
          <p class="mt-0.5 text-sm text-slate-500">{{ card.tagline }}</p>
        </div>

        <div class="mt-5">
          <p class="flex flex-wrap items-baseline gap-1.5">
            <span class="font-figures text-4xl font-extrabold tracking-tight text-slate-900">{{ card.prefix }}{{ formatPrice(priceOf(card.price, interval), currency) }}</span>
            <span class="text-sm font-medium text-slate-500">{{ interval === 'Yearly' ? '/año' : '/mes' }}{{ card.unit }}</span>
          </p>
          <p class="mt-1 min-h-5 text-xs text-slate-500">
            <template v-if="interval === 'Yearly'">
              Equivale a {{ monthlyEquivalent(card.price.yearlyPriceCents) }}/mes<template v-if="freeMonths(card.price) > 0"> · <strong class="text-success">{{ freeText(freeMonths(card.price)) }}</strong></template>
            </template>
            <template v-else>O {{ formatPrice(card.price.yearlyPriceCents, currency) }}/año{{ card.unit }} pagando de una vez</template>
          </p>
          <p v-if="card.extra" class="mt-1 text-xs font-medium text-slate-700">{{ card.extra }}</p>
        </div>

        <div class="mt-5 flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
          <IconTag :icon="card.item === 'Club' ? 'shield-halved' : 'user-group'" />
          <div class="min-w-0">
            <p class="font-semibold text-slate-900">{{ card.note }}</p>
            <p class="text-xs text-slate-500">{{ card.noteDetail }}</p>
          </div>
        </div>

        <ul class="mt-5 flex-1 space-y-2 text-sm text-slate-700">
          <li v-for="feature in card.features" :key="feature" class="flex items-start gap-2.5">
            <Icon icon="check" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            <span>{{ feature }}</span>
          </li>
        </ul>

        <div class="mt-6">
          <slot name="action" :item="card.item" :price-cents="priceOf(card.price, interval)" />
        </div>
      </article>
    </div>
  </div>
</template>
