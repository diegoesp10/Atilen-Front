<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import TeamName from '@/components/teams/TeamName.vue';
import { currentAddOns, renewalAddOns, subscriptionLabel } from '@/components/licensing/plans';
import type { ClubLicenseDto } from '@/types/api';
import {
  billingIntervalLabels,
  formatDate,
  formatPrice,
  formatStorage,
  licenseStatusLabels,
  licenseStatusTone,
  staffCountLabel,
  teamCountLabel,
} from '@/utils/format';

/**
 * La licencia del club en «Precios»: su estado, lo contratado, el próximo cobro, los técnicos nombrados, el espacio de
 * vídeo, los equipos que cubre y paga con sus técnicos y lo que cambia en la renovación.
 */
const props = defineProps<{ license: ClubLicenseDto; currency: string }>();

const money = (cents: number) => formatPrice(cents, props.currency);
const renewalChange = computed(() => {
  const l = props.license;
  return l.nextStaffSeats !== null || l.nextBilledTeams !== null || l.storage.nextPacks !== null || !!l.nextInterval;
});
const fullTeams = computed(() => props.license.storage.teams.filter((t) => t.full).length);
</script>

<template>
  <section class="card mx-auto mt-6 max-w-4xl">
    <div class="flex flex-wrap items-center gap-3">
      <div class="min-w-0 flex-1">
        <p class="eyebrow">Licencia del club</p>
        <h2 class="min-w-0 break-words text-lg font-bold text-slate-900">{{ license.clubName }}</h2>
      </div>
      <Badge :tone="licenseStatusTone[license.status]">{{ licenseStatusLabels[license.status] }}</Badge>
    </div>

    <dl class="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-xs text-slate-500">Licencia</dt>
        <dd class="font-semibold text-slate-900">
          <template v-if="license.contracted">{{ subscriptionLabel(currentAddOns(license)) }} · {{ billingIntervalLabels[license.interval!].toLowerCase() }}</template>
          <template v-else>Prueba con {{ staffCountLabel(license.staffLimit) }}</template>
        </dd>
      </div>
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-xs text-slate-500">
          <template v-if="license.status === 'Expired'">Caducó el</template>
          <template v-else-if="license.renewsOn">Próximo cobro</template>
          <template v-else-if="license.status === 'Trial'">Prueba hasta el</template>
          <template v-else>Acceso hasta el</template>
        </dt>
        <dd class="font-semibold text-slate-900">
          <template v-if="license.renewsOn && license.status !== 'Expired'">{{ money(license.renewalPriceCents ?? 0) }} el {{ formatDate(license.renewsOn) }}</template>
          <template v-else>{{ formatDate(license.validUntil) }}</template>
        </dd>
      </div>
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-xs text-slate-500">Técnicos nombrados</dt>
        <dd class="font-semibold" :class="license.staffInUse >= license.staffLimit && license.staffLimit > 0 ? 'text-warning' : 'text-slate-900'">{{ license.staffInUse }} de {{ license.staffLimit }}</dd>
      </div>
      <div class="rounded-lg bg-surface-2 px-3 py-2">
        <dt class="text-xs text-slate-500">Espacio de vídeo, entre {{ teamCountLabel(license.storage.teams.length) }}</dt>
        <dd class="font-semibold" :class="fullTeams > 0 ? 'text-danger' : 'text-slate-900'">
          {{ formatStorage(license.storage.usedBytes) }} de {{ formatStorage(license.storage.limitBytes) }}<template v-if="fullTeams > 0"> · {{ fullTeams }} sin sitio</template>
        </dd>
      </div>
    </dl>

    <div class="mt-4">
      <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Equipos que cubre y paga · técnicos de cada uno</p>
      <ul class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <li v-for="t in license.teams" :key="t.teamId" class="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
          <TeamName :name="t.teamName" :crest-url="t.teamCrestUrl" :team-id="t.teamId" size="sm" class="min-w-0" />
          <span class="shrink-0 text-xs font-semibold text-slate-600">{{ staffCountLabel(t.staffCount) }}</span>
        </li>
      </ul>
    </div>
    <p v-if="renewalChange" class="mt-3 text-xs text-slate-500">
      <Icon icon="calendar-check" class="mr-1 h-3 w-3" />En la próxima renovación pasa a
      <strong class="text-slate-700">{{ subscriptionLabel(renewalAddOns(license)) }} {{ billingIntervalLabels[license.nextInterval ?? license.interval!].toLowerCase() }}</strong>.
    </p>
  </section>
</template>
