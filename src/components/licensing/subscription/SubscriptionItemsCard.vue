<script setup lang="ts">
import { computed } from 'vue';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { clubSubscriptionItems } from './subscriptionView';

/**
 * Lo que tiene el club ahora, una tesela por concepto: la licencia de club, sus equipos, las de técnico (cuántas se usan)
 * y el espacio de vídeo, con lo que cuesta cada una en su periodo cuando está contratada y los cambios pedidos para la
 * renovación. Una columna en el móvil, dos en cuanto caben y las cuatro en fila con sitio (por el ancho de la tarjeta, no
 * de la pantalla).
 */
const props = defineProps<{ license: ClubLicenseDto; catalog: LicensingCatalogDto }>();

const items = computed(() => clubSubscriptionItems(props.license, props.catalog));
</script>

<template>
  <section class="card" aria-labelledby="subscription-items">
    <h2 id="subscription-items" class="font-semibold text-slate-900">Tus licencias</h2>
    <div class="@container mt-4">
      <ul class="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
        <li v-for="item in items" :key="item.key" class="flex min-w-0 flex-col rounded-xl border border-line bg-surface-2 p-4">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Icon :icon="item.icon" class="h-3.5 w-3.5 shrink-0 text-slate-400" />{{ item.title }}
          </p>
          <p class="mt-2 font-figures text-2xl font-extrabold leading-none tabular-nums text-slate-900">{{ item.amount }}</p>
          <p class="mt-1.5 break-words text-xs text-slate-600">{{ item.detail }}</p>
          <p v-if="item.next" class="mt-1 break-words text-xs text-slate-500">
            <Icon icon="calendar-check" class="mr-1 h-3 w-3 text-slate-400" />{{ item.next }}
          </p>
          <p v-if="item.price" class="mt-auto pt-3 text-sm font-semibold tabular-nums text-slate-800">{{ item.price }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
