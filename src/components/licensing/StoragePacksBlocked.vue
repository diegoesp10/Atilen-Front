<script setup lang="ts">
import type { ClubLicenseDto } from '@/types/api';
import { formatDate } from '@/utils/format';

/**
 * Por qué no se puede ampliar ahora el espacio de los equipos: la licencia caducada, la renovación cancelada o la prueba
 * sin contratar. Una vez para todos los equipos; con la licencia contratada y renovándose no dice nada.
 */
withDefaults(defineProps<{ license: ClubLicenseDto; plansLink?: boolean }>(), { plansLink: true });
</script>

<template>
  <p v-if="license.status === 'Expired'" class="text-sm text-slate-500">
    Con la licencia caducada no se puede ampliar el espacio: renuévala primero. Los vídeos se conservan.
  </p>
  <p v-else-if="license.contracted && !license.autoRenew" class="text-sm text-slate-500">
    Con la renovación cancelada no se puede cambiar el espacio: cada equipo tiene el suyo hasta el {{ formatDate(license.validUntil) }}.
  </p>
  <p v-else-if="!license.contracted" class="text-sm text-slate-500">
    La prueba incluye {{ license.storage.includedGb }} GB por equipo. Para ampliarlo, primero
    <RouterLink v-if="plansLink" :to="{ name: 'licenses' }" class="font-medium text-accent-400 hover:underline">contrata la licencia de club</RouterLink>
    <template v-else>contrata la licencia de club</template>: si lo haces durante la prueba, no se cobra nada hasta que acabe.
  </p>
</template>
