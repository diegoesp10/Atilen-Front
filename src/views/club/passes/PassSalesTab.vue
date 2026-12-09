<script setup lang="ts">
import StatCard from '@/components/ui/StatCard.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { fixture } from '@/components/passes/passes';
import type { PassEarningsDto, PassSaleDto } from '@/types/api';
import { formatKickoff, formatMoney, passContents } from '@/utils/format';
import type { SaleSortKey } from './clubPasses';

/** «Ventas»: lo vendido y su reparto, y las últimas ventas (ya ordenadas: el orden lo guarda la página). */
defineProps<{ earnings: PassEarningsDto; sales: PassSaleDto[]; sortState: (key: SaleSortKey) => { active: boolean; desc: boolean } }>();
const emit = defineEmits<{ sort: [key: SaleSortKey] }>();
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-4">
    <StatCard label="Pases vendidos" :value="earnings.salesCount" />
    <StatCard label="Total cobrado" :value="formatMoney(earnings.grossCents, earnings.currency)" />
    <StatCard :label="`Para el club (${earnings.clubSharePercent} %)`" :value="formatMoney(earnings.clubShareCents, earnings.currency)" />
    <StatCard label="Gestión de la plataforma" :value="formatMoney(earnings.platformShareCents, earnings.currency)" />
  </div>

  <section class="card mt-6">
    <h2 class="font-semibold text-slate-900">Últimas ventas</h2>
    <p v-if="earnings.recent.length === 0" class="mt-1 text-sm text-slate-500">Todavía no habéis vendido ningún pase.</p>
    <div v-else class="mt-2 overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="py-2 pr-3 text-left" label="Fecha" title="Fecha de la venta" v-bind="sortState('date')" @sort="emit('sort', 'date')" />
            <SortHeader class="px-2 py-2 text-left" label="Partido" title="Fecha del partido" v-bind="sortState('match')" @sort="emit('sort', 'match')" />
            <SortHeader class="px-2 py-2 text-left" label="Comprador" v-bind="sortState('buyer')" @sort="emit('sort', 'buyer')" />
            <SortHeader class="px-2 py-2 text-right" label="Importe" v-bind="sortState('amount')" @sort="emit('sort', 'amount')" />
            <SortHeader class="px-2 py-2 text-right" label="Club" title="Parte del club" v-bind="sortState('club')" @sort="emit('sort', 'club')" />
            <SortHeader class="py-2 pl-2 pr-1 text-right" label="Plataforma" title="Parte de la plataforma" v-bind="sortState('platform')" @sort="emit('sort', 'platform')" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="sale in sales" :key="sale.id">
            <td class="py-2 pr-3 whitespace-nowrap text-slate-600">{{ formatKickoff(sale.paidAt) }}</td>
            <td class="px-2 py-2">
              <p class="text-slate-900">{{ sale.match ? fixture(sale.match) : 'Partido' }}</p>
              <p class="text-xs text-slate-500">{{ passContents(sale.includesSheet, sale.includesVideo) }} · {{ sale.teamName }}</p>
            </td>
            <td class="px-2 py-2 text-slate-700">{{ sale.buyer ?? '—' }}</td>
            <td class="px-2 py-2 text-right tabular-nums">{{ formatMoney(sale.amountCents, sale.currency) }}</td>
            <td class="px-2 py-2 text-right tabular-nums text-success">{{ formatMoney(sale.clubShareCents, sale.currency) }}</td>
            <td class="py-2 pl-2 pr-1 text-right tabular-nums text-slate-500">{{ formatMoney(sale.platformShareCents, sale.currency) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
