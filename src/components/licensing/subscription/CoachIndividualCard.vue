<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { IndividualLicenseDto, LicensingCatalogDto } from '@/types/api';
import { formatPrice, individualLicenseLabels, licenseStatusLabels, licenseStatusTone } from '@/utils/format';
import { individualLicenseLine } from './subscriptionView';

/**
 * La licencia individual del técnico en «Mi suscripción»: sus herramientas propias (biblioteca, agenda, previas) cuando no
 * le cubre la de un club. Si le cubre su club y nunca la ha tenido, solo se dice; si la tiene, en qué punto está. Se
 * contrata y se gestiona en /licencias.
 */
const props = defineProps<{ license: IndividualLicenseDto | null; catalog: LicensingCatalogDto }>();

const plansLink = { name: 'licenses' };
const covered = computed(() => !props.license || props.license.coveredByClub);
const subscribed = computed(() => !!props.license?.contracted && props.license.status !== 'Expired');
const line = computed(() => (props.license ? individualLicenseLine(props.license, props.catalog.currency) : null));
const price = computed(() => {
  const p = props.catalog.individualCoach;
  return `${formatPrice(p.monthlyPriceCents, props.catalog.currency)}/mes o ${formatPrice(p.yearlyPriceCents, props.catalog.currency)}/año`;
});
</script>

<template>
  <section class="card flex flex-col" aria-labelledby="subscription-individual">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex items-center gap-1">
        <h2 id="subscription-individual" class="font-semibold text-slate-900">{{ individualLicenseLabels.Coach }}</h2>
        <InfoTip label="Para qué sirve la licencia individual">
          Te da tus herramientas propias (tu biblioteca de ejercicios, tu agenda y la previa de cualquier partido) cuando no te cubre
          la licencia de un club. Mientras estés en un equipo con licencia van incluidas; si te quedas sin club, cuesta {{ price }}.
        </InfoTip>
      </div>
      <Badge v-if="covered" tone="green">Te cubre tu club</Badge>
      <Badge v-else-if="license" :tone="licenseStatusTone[license.status]">{{ licenseStatusLabels[license.status] }}</Badge>
    </div>

    <p v-if="!license" class="mt-3 text-sm text-slate-600">No la necesitas: tus herramientas propias van incluidas en la licencia de tu club.</p>
    <template v-else>
      <p class="mt-3 text-sm text-slate-600">{{ line }}</p>
      <p v-if="license.coveredByClub && subscribed && license.autoRenew" class="mt-1 text-xs text-slate-500">
        Mientras te cubra tu club no la necesitas: si cancelas la renovación no se cobra nada más.
      </p>
    </template>

    <div v-if="license" class="mt-auto pt-4">
      <RouterLink v-if="!subscribed && !license.coveredByClub" :to="plansLink" class="btn-primary btn-sm py-1.5">
        <Icon icon="star" class="h-3.5 w-3.5" />{{ license.status === 'Expired' ? 'Renovar mi licencia' : 'Contratar mi licencia' }}
      </RouterLink>
      <RouterLink v-else-if="subscribed" :to="plansLink" class="btn-secondary btn-sm py-1.5">
        <Icon icon="credit-card" class="h-3.5 w-3.5" />Gestionar mi licencia
      </RouterLink>
    </div>
  </section>
</template>
