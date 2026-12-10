<script setup lang="ts">
import StoragePacksBlocked from '@/components/licensing/StoragePacksBlocked.vue';
import StoragePacksEditor from '@/components/licensing/StoragePacksEditor.vue';
import TeamStorageItem from '@/components/licensing/TeamStorageItem.vue';
import { priceOf } from '@/components/licensing/plans';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { formatPrice } from '@/utils/format';

/**
 * El espacio de vídeo de cada equipo en «Precios»: lo incluido y lo que cuesta cada ampliación y, para el club
 * (`license`), el de cada uno de sus equipos con sus ampliaciones, que se cambian con la licencia contratada.
 */
const props = defineProps<{ catalog: LicensingCatalogDto; license: ClubLicenseDto | null; subscribed: boolean }>();
const emit = defineEmits<{ changed: [license: ClubLicenseDto, notice: string] }>();

const money = (cents: number) => formatPrice(cents, props.catalog.currency);
</script>

<template>
  <section class="card mx-auto mt-8 max-w-4xl">
    <div class="flex items-start gap-3">
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-500" aria-hidden="true">
        <Icon icon="hard-drive" class="h-4 w-4" />
      </span>
      <div class="min-w-0 flex-1">
        <h2 class="text-lg font-bold text-slate-900">Espacio de vídeo</h2>
        <p class="text-sm text-slate-500">
          Cada equipo tiene su espacio: <strong class="text-slate-700">{{ catalog.includedStorageGb }} GB</strong> para sus vídeos, también en la
          prueba (un partido entero en 1080p ronda los 6 GB antes de comprimirlo). Si a un equipo se le queda corto, el club le añade
          ampliaciones de {{ catalog.storagePackGb }} GB por {{ money(priceOf(catalog.storagePack, 'Monthly')) }}/mes o
          {{ money(priceOf(catalog.storagePack, 'Yearly')) }}/año cada una.
        </p>
      </div>
    </div>
    <template v-if="license">
      <StoragePacksBlocked v-if="!subscribed" :license="license" :plans-link="false" class="mt-4" />
      <ul class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <li v-for="team in license.storage.teams" :key="team.teamId" class="min-w-0">
          <TeamStorageItem :team="team">
            <StoragePacksEditor v-if="subscribed" :license="license" :catalog="catalog" :team="team" @changed="(updated, notice) => emit('changed', updated, notice)" />
          </TeamStorageItem>
        </li>
      </ul>
      <RouterLink :to="{ name: 'club-storage' }" class="tap-target mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent-400 hover:underline">
        Ver qué ocupa cada partido<Icon icon="chevron-right" class="h-3 w-3" />
      </RouterLink>
    </template>
  </section>
</template>
