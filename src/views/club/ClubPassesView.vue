<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import ResponsiveTabs from '@/components/ui/ResponsiveTabs.vue';
import LoadError from '@/components/ui/LoadError.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useSort } from '@/composables/useSort';
import { useAuthStore } from '@/stores/auth';
import type { GivenPassesDto, PassEarningsDto, PassSaleDto } from '@/types/api';
import ClubBalanceCard from '@/components/passes/ClubBalanceCard.vue';
import ClubPayoutsTab from '@/components/passes/ClubPayoutsTab.vue';
import GivenPassesTable from '@/components/passes/GivenPassesTable.vue';
import PassGenerator from '@/components/passes/PassGenerator.vue';
import PassPricesTab from './passes/PassPricesTab.vue';
import PassRequestsTab from './passes/PassRequestsTab.vue';
import PassSalesTab from './passes/PassSalesTab.vue';
import { clubPassesTabOf, clubPassesTabs as tabs, type ClubPassesTab as Tab, type SaleSortKey } from './passes/clubPasses';
import { useClubPayouts } from './passes/useClubPayouts';
import { usePassPrices } from './passes/usePassPrices';
import { usePassRequests } from './passes/usePassRequests';

/**
 * «Pases del club»: las solicitudes, los pases dados, generar uno, los precios, lo vendido y los cobros, con el saldo
 * arriba en todas las pestañas. Cada pestaña carga lo suyo al abrirla; lo que se escribe y el orden de sus tablas se
 * guardan aquí para que sigan al volver. Las piezas van en `passes/`.
 */
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const tab = computed<Tab>(() => clubPassesTabOf(route.query));
// Lo elegido en «Generar un pase» (plantilla y partido, en la dirección) se olvida al cambiar de pestaña.
const selectTab = (id: Tab) =>
  void router.replace({ query: { ...route.query, tab: id === 'solicitudes' ? undefined : id, plantilla: undefined, partido: undefined } });

// Lo que falla al guardar (aprobar, precios, cobros) va en `error`, sobre la pestaña; lo que falla al cargar la pestaña,
// en `loadError`, en su lugar y con «Volver a intentarlo»: así nunca sale el error junto a una pestaña vacía.
const error = ref<string | null>(null);
const loadError = ref<string | null>(null);
const loading = ref(false);
// Lo que se está guardando: una solicitud, los precios generales o los de un partido.
const busy = ref<string | null>(null);

// --- Saldo y cobros ---
const { payouts, payoutBusy, payoutNotice, freeOnly, loadPayouts, onboard, cobrar } = useClubPayouts(error);

// --- Solicitudes ---
const { pending, decided, approving, form, startApprove, approve, reject, loadRequests } = usePassRequests({ error, busy, freeOnly });

// --- Generados: todos los pases de los equipos del club, con quién los dio y si los han canjeado ---
const given = shallowRef<GivenPassesDto | null>(null);

async function loadGiven() {
  given.value = await api.passes.given();
}

async function refreshGiven() {
  try {
    await loadGiven();
  } catch (e) {
    error.value = errorMessage(e);
  }
}

// --- Precios ---
const { prices, defaults, onlyWithContent, rowDrafts, saved, fillPrices, sortedMatchRows, sortMatchRows, matchRowSortState, saveDefaults, saveRow } =
  usePassPrices({ error, busy, freeOnly });

// --- Ventas ---
const earnings = shallowRef<PassEarningsDto | null>(null);
const sales = computed(() => earnings.value?.recent ?? []);
const { sorted: sortedSales, sortBy: sortSales, state: saleSortState } = useSort<PassSaleDto, SaleSortKey>(
  sales,
  {
    date: (s) => Date.parse(s.paidAt),
    match: (s) => (s.match ? Date.parse(s.match.kickoffAt) : null),
    buyer: (s) => s.buyer,
    amount: (s) => s.amountCents,
    club: (s) => s.clubShareCents,
    platform: (s) => s.platformShareCents,
  },
  'date',
  { ascendingFirst: ['buyer'] },
);

async function load() {
  if (!auth.isClub) return;
  loading.value = true;
  error.value = null;
  loadError.value = null;
  try {
    // El saldo va arriba en todas las pestañas: se carga con la primera que se abre y se refresca al entrar en «Cobros».
    const balance = tab.value === 'cobros' || !payouts.value ? loadPayouts() : null;
    if (tab.value === 'solicitudes') await loadRequests();
    else if (tab.value === 'generados') await loadGiven();
    else if (tab.value === 'precios') fillPrices(await api.passes.prices());
    else if (tab.value === 'ventas') earnings.value = await api.passes.earnings();
    await balance;
  } catch (e) {
    loadError.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

watch(tab, () => { saved.value = null; void load(); }, { immediate: true });
</script>

<template>
  <div>
    <PageHeader title="Pases del club" subtitle="Quién ve el acta interna y el vídeo de vuestros partidos sin ser de la plantilla: las solicitudes, los pases que habéis dado (y si los han canjeado), generar uno, los precios, lo vendido y lo que tenéis por cobrar." />
    <div class="-mt-2 mb-4 flex justify-end">
      <RouterLink :to="{ name: 'my-passes' }" class="btn-ghost btn-sm"><Icon icon="ticket" class="mr-1.5 h-3 w-3" />Pases que habéis canjeado de otros clubes</RouterLink>
    </div>

    <Alert v-if="!auth.isClub" kind="warning">Solo las cuentas de club gestionan los pases y sus precios.</Alert>

    <template v-else>
      <ClubBalanceCard
        v-if="payouts"
        :data="payouts"
        :busy="payoutBusy"
        :show-details="tab !== 'cobros'"
        class="mb-4"
        @cobrar="cobrar"
        @onboard="onboard"
        @details="selectTab('cobros')"
      />
      <Alert v-if="payoutNotice" kind="success" class="mb-4">{{ payoutNotice }}</Alert>

      <ResponsiveTabs
        :items="tabs.map((item) => ({ key: item.id, label: item.label, short: item.short, count: item.id === 'solicitudes' && pending.length ? pending.length : null }))"
        :model-value="tab"
        label="Pases del club"
        class="mb-4"
        @update:model-value="(key) => selectTab(key as Tab)"
      />

      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <LoadingState v-if="loading" label="Cargando los pases" shape="list" />
      <LoadError v-else-if="loadError" :message="loadError" :on-retry="load" />

      <!-- Solicitudes -->
      <PassRequestsTab
        v-else-if="tab === 'solicitudes'"
        v-model:approving="approving"
        v-model:form="form"
        :pending="pending"
        :decided="decided"
        :busy="busy"
        :free-only="freeOnly"
        @start-approve="startApprove"
        @approve="approve"
        @reject="reject"
      />

      <!-- Generados -->
      <section v-else-if="tab === 'generados' && given" class="card">
        <h2 class="sr-only">Pases que habéis dado</h2>
        <p class="mb-3 text-xs text-slate-500">
          Todos los de vuestros equipos: los que da el club, los de las solicitudes que aprobáis y los que genera vuestro cuerpo
          técnico (desde el acta interna o desde sus pases), con quién dio cada uno y si lo han canjeado. Solo se revocan
          los que siguen sin canjear: uno canjeado, aunque fuera gratis, ya es de quien lo canjeó.
        </p>
        <GivenPassesTable :passes="given.passes" club @changed="refreshGiven" />
      </section>

      <!-- Generar un pase -->
      <PassGenerator v-else-if="tab === 'generar'" club />

      <!-- Precios -->
      <PassPricesTab
        v-else-if="tab === 'precios' && prices"
        v-model:defaults="defaults"
        v-model:row-drafts="rowDrafts"
        v-model:only-with-content="onlyWithContent"
        :prices="prices"
        :match-rows="sortedMatchRows"
        :sort-state="matchRowSortState"
        :free-only="freeOnly"
        :busy="busy"
        :saved="saved"
        @sort="sortMatchRows"
        @save-defaults="saveDefaults"
        @save-row="saveRow"
      />

      <!-- Ventas -->
      <PassSalesTab v-else-if="tab === 'ventas' && earnings" :earnings="earnings" :sales="sortedSales" :sort-state="saleSortState" @sort="sortSales" />

      <!-- Cobros -->
      <ClubPayoutsTab v-else-if="tab === 'cobros' && payouts" :data="payouts" :busy="payoutBusy !== null" @onboard="onboard" />
    </template>
  </div>
</template>
