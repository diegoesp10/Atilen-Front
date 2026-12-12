<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn } from '@/components/ui/table';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import StatCard from '@/components/ui/StatCard.vue';
import { useSort } from '@/composables/useSort';
import type { ClubEarningsRowDto, PlatformPassEarningsDto } from '@/types/api';
import { formatMoney } from '@/utils/format';

const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const data = ref<PlatformPassEarningsDto | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

const clubs = computed(() => data.value?.clubs ?? []);
const money = (cents: number) => formatMoney(cents, data.value?.currency ?? 'EUR');
type SortKey = 'club' | 'sales' | 'gross' | 'clubShare' | 'platform';
const sort = useSort<ClubEarningsRowDto, SortKey>(
  clubs,
  {
    club: (r) => r.clubName,
    sales: (r) => r.salesCount,
    gross: (r) => r.grossCents,
    clubShare: (r) => r.clubShareCents,
    platform: (r) => r.platformShareCents,
  },
  'platform',
  { ascendingFirst: ['club'] },
);
const columns: FitColumn<SortKey>[] = [
  { key: 'club', label: 'Club', kind: 'text', bare: true, class: 'text-slate-900' },
  { key: 'sales', label: 'Ventas', align: 'right', inline: true, class: 'tabular-nums' },
  { key: 'gross', label: 'Total', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap' },
  { key: 'clubShare', label: 'Club', name: 'Parte del club', title: 'Parte del club', align: 'right', class: 'tabular-nums whitespace-nowrap text-slate-600' },
  { key: 'platform', label: 'Plataforma', name: 'Parte de la plataforma', title: 'Parte de la plataforma', align: 'right', class: 'tabular-nums whitespace-nowrap font-semibold text-slate-900' },
];

async function load() {
  loading.value = true;
  error.value = null;
  try {
    data.value = await adminApi.passEarnings(props.token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
defineExpose({ load });
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-semibold text-slate-900">Pases vendidos</h2>
        <p class="text-xs text-slate-500">Acceso a actas internas y vídeos que venden los clubes. Cada venta guarda su reparto: lo del club y lo de la plataforma.</p>
      </div>
      <button type="button" class="btn-ghost btn-sm" :disabled="loading" @click="load"><Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Actualizar</button>
    </div>

    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
    <LoadingState v-if="loading && !data" label="Cargando las ventas de pases" shape="table" class="mt-4" />

    <template v-else-if="data">
      <div class="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pases vendidos" :value="data.salesCount" />
        <StatCard label="Total cobrado" :value="money(data.grossCents)" />
        <StatCard label="Para los clubes" :value="money(data.clubShareCents)" />
        <StatCard label="Para la plataforma" :value="money(data.platformShareCents)" accent />
      </div>

      <p v-if="data.clubs.length === 0" class="mt-4 text-sm text-slate-500">Ningún club ha vendido pases todavía.</p>
      <FitTable v-else :columns="columns" :sort="sort" :row-key="(club) => club.clubId" label="Columna por la que se ordenan los clubes" class="mt-4">
        <template #club="{ row }">{{ row.clubName }}</template>
        <template #sales="{ row }">{{ row.salesCount }}</template>
        <template #gross="{ row }">{{ money(row.grossCents) }}</template>
        <template #clubShare="{ row }">{{ money(row.clubShareCents) }}</template>
        <template #platform="{ row }">{{ money(row.platformShareCents) }}</template>
      </FitTable>
    </template>
  </section>
</template>
