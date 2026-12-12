<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import EmailText from '@/components/ui/EmailText.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn } from '@/components/ui/table';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import StatCard from '@/components/ui/StatCard.vue';
import { useSort } from '@/composables/useSort';
import type { HistoryClubDto, MatchDto, MatchPassStatus, PassHistoryDto, PassHistoryFilters, PassHistoryRowDto, PassTransactionRowDto, PassTransactionsDto } from '@/types/api';
import { formatDate, formatKickoff, formatMoney, passContents, passPrice, passStatusLabels, type Tone } from '@/utils/format';
import { movementKindLabels, movementKindTone, payoutStatusLabels, payoutStatusTone, providerLabel, signedMoney } from '@/components/passes/passes';

/**
 * «Histórico de pases» del administrador: todos los pases generados (quién, cómo y para quién, qué pasó con ellos y cómo
 * se pagaron) y el histórico interno de transacciones (ventas, cobros de los clubes y cobros devueltos, con el saldo de
 * cada club tras cada línea). Los dos se acotan por club y por días.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

type View = 'passes' | 'transactions';
const view = ref<View>('passes');
const viewOptions = [
  { value: 'passes' as const, label: 'Pases generados' },
  { value: 'transactions' as const, label: 'Transacciones' },
];

const filters = reactive<PassHistoryFilters>({ clubId: null, from: null, to: null });
const invalidRange = computed(() => !!filters.from && !!filters.to && filters.to < filters.from);
const history = shallowRef<PassHistoryDto | null>(null);
const ledger = shallowRef<PassTransactionsDto | null>(null);
const clubs = shallowRef<HistoryClubDto[]>([]);
const clubOptions = computed(() => clubs.value.map((c) => ({ value: c.id, label: c.name })));
const loading = ref(false);
const error = ref<string | null>(null);

async function load() {
  if (invalidRange.value) return;
  loading.value = true;
  error.value = null;
  const current: PassHistoryFilters = { clubId: filters.clubId, from: filters.from || null, to: filters.to || null };
  try {
    if (view.value === 'passes') {
      history.value = await adminApi.passHistory(props.token, current);
      clubs.value = history.value.clubs;
    } else {
      ledger.value = await adminApi.passTransactions(props.token, current);
      clubs.value = ledger.value.clubs;
    }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

watch(view, () => void load());
watch(() => [filters.clubId, filters.from, filters.to], () => void load());
onMounted(load);

const clearFilters = () => Object.assign(filters, { clubId: null, from: null, to: null });
const hasFilters = computed(() => !!(filters.clubId || filters.from || filters.to));
const fixture = (match: MatchDto) => `${match.homeTeam.name} - ${match.awayTeam.name}`;
const money = (cents: number, currency: string) => formatMoney(cents, currency);

// --- Pases generados ---
const passTone: Record<MatchPassStatus, Tone> = { Pending: 'blue', Redeemed: 'green', Revoked: 'slate', Expired: 'slate' };
const passRows = computed(() => history.value?.passes ?? []);
type PassSortKey = 'created' | 'club' | 'match' | 'price' | 'status' | 'paid';
const passSort = useSort<PassHistoryRowDto, PassSortKey>(
  passRows,
  {
    created: (p) => Date.parse(p.createdAt),
    club: (p) => p.clubName,
    match: (p) => (p.match ? Date.parse(p.match.kickoffAt) : null),
    price: (p) => p.priceCents,
    status: (p) => passStatusLabels[p.status],
    paid: (p) => p.paidCents,
  },
  'created',
  { ascendingFirst: ['club', 'status'] },
);
const passColumns: FitColumn<PassSortKey, 'pass'>[] = [
  { key: 'created', label: 'Generado', kind: 'date', class: 'text-slate-700' },
  { key: 'pass', label: 'Pase', fixed: true, bare: true },
  { key: 'club', label: 'Club', kind: 'text', bare: true },
  { key: 'match', label: 'Partido', title: 'Fecha del partido', kind: 'date', bare: true, class: 'min-w-40' },
  { key: 'price', label: 'Precio', align: 'right', class: 'tabular-nums whitespace-nowrap' },
  { key: 'status', label: 'Estado', kind: 'text', bare: true, class: 'min-w-36' },
  { key: 'paid', label: 'Pago', title: 'Lo pagado y su reparto', align: 'right' },
];

function passOutcome(p: PassHistoryRowDto) {
  if (p.redeemedAt) return `${p.redeemedBy ?? 'Alguien'} · ${formatKickoff(p.redeemedAt)}`;
  if (p.revokedAt) return `Revocado el ${formatDate(p.revokedAt)}`;
  return p.status === 'Expired' ? `Caducó el ${formatDate(p.expiresAt)}` : `Se puede canjear hasta el ${formatDate(p.expiresAt)}`;
}

// --- Transacciones ---
const txRows = computed(() => ledger.value?.transactions ?? []);
type TxSortKey = 'date' | 'kind' | 'club' | 'gross' | 'clubCents' | 'platform' | 'balance';
const txSort = useSort<PassTransactionRowDto, TxSortKey>(
  txRows,
  {
    date: (t) => Date.parse(t.occurredAt),
    kind: (t) => movementKindLabels[t.kind],
    club: (t) => t.clubName,
    gross: (t) => t.grossCents,
    clubCents: (t) => t.clubCents,
    platform: (t) => t.platformCents,
    balance: (t) => t.clubBalanceAfterCents,
  },
  'date',
  { ascendingFirst: ['kind', 'club'] },
);
const txColumns: FitColumn<TxSortKey, 'concept' | 'gateway'>[] = [
  { key: 'date', label: 'Fecha', kind: 'date', bare: true, inline: true, class: 'text-slate-700' },
  { key: 'kind', label: 'Tipo', kind: 'text', bare: true, inline: true },
  { key: 'club', label: 'Club', kind: 'text', bare: true, class: 'text-slate-900' },
  { key: 'concept', label: 'Concepto', fixed: true, bare: true, class: 'min-w-48' },
  { key: 'gross', label: 'Bruto', title: 'Lo que pagó el comprador', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap text-slate-700' },
  { key: 'clubCents', label: 'Club', name: 'Parte del club', title: 'Lo que suma o resta al saldo del club', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap' },
  { key: 'platform', label: 'Plataforma', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap text-slate-700' },
  { key: 'balance', label: 'Saldo', name: 'Saldo del club', title: 'Saldo del club tras la línea', align: 'right', inline: true, class: 'tabular-nums whitespace-nowrap font-semibold text-slate-900' },
  { key: 'gateway', label: 'Pasarela', fixed: true, class: 'text-xs text-slate-500' },
];

function payoutNote(t: PassTransactionRowDto) {
  if (t.payoutStatus === 'Paid' && t.payoutPaidAt) return `Llegó el ${formatDate(t.payoutPaidAt)}`;
  if (t.payoutStatus === 'Failed' && t.payoutFailureReason) return t.payoutFailureReason;
  return null;
}
</script>

<template>
  <section class="space-y-6">
    <div class="card space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="font-semibold text-slate-900">Histórico de pases</h2>
          <p class="text-xs text-slate-500">
            Todo lo que queda guardado de los pases: cada pase generado y cómo se pagó, y el histórico interno de transacciones con
            el saldo de cada club.
          </p>
        </div>
        <button type="button" class="btn-ghost btn-sm" :disabled="loading" @click="load"><Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Actualizar</button>
      </div>
      <ChoiceToggle v-model="view" :options="viewOptions" label="Qué histórico" min-item="8rem" />
      <div class="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
        <label class="max-[374px]:col-span-2 sm:w-40">
          <span class="label">Desde</span>
          <input v-model.lazy="filters.from" type="date" class="input" :max="filters.to ?? undefined" />
        </label>
        <label class="max-[374px]:col-span-2 sm:w-40">
          <span class="label">Hasta</span>
          <input v-model.lazy="filters.to" type="date" class="input" :min="filters.from ?? undefined" :aria-invalid="invalidRange" />
        </label>
        <div class="col-span-2 min-w-0 sm:min-w-64 sm:flex-1">
          <label class="label" for="pass-history-club">Club</label>
          <SearchSelect id="pass-history-club" placeholder="Todos los clubes" :model-value="filters.clubId" :options="clubOptions" clearable @update:model-value="filters.clubId = ($event as string | null)" />
        </div>
        <button v-if="hasFilters" type="button" class="btn-ghost btn-sm col-span-2 justify-self-start" @click="clearFilters">Quitar filtros</button>
      </div>
      <p v-if="invalidRange" class="text-xs text-danger">«Hasta» no puede ser antes que «Desde».</p>
    </div>

    <Alert v-if="error" kind="error">{{ error }}</Alert>

    <!-- Pases generados -->
    <template v-if="view === 'passes'">
      <LoadingState v-if="loading && !history" label="Cargando los pases" shape="table" />
      <template v-else-if="history">
        <div class="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Pases generados" :value="history.total" :hint="`${history.pending} sin canjear · ${history.revoked} revocados · ${history.expired} caducados`" />
          <StatCard label="Canjeados" :value="history.redeemed" :hint="`${history.sold} pagados`" />
          <StatCard label="Cobrado a compradores" :value="money(history.grossCents, history.currency)" :hint="`Para los clubes ${money(history.clubShareCents, history.currency)}`" />
          <StatCard label="Para la plataforma" :value="money(history.platformShareCents, history.currency)" accent />
        </div>

        <section class="card">
          <p v-if="history.passes.length === 0" class="text-sm text-slate-500">No hay pases con este filtro.</p>
          <FitTable v-else :columns="passColumns" :sort="passSort" :row-key="(pass) => pass.id" label="Columna por la que se ordenan los pases">
            <template #created="{ row }">
              {{ formatKickoff(row.createdAt) }}
              <p class="text-xs text-slate-500">por {{ row.createdBy }}</p>
            </template>
            <template #pass="{ row }">
              <code class="whitespace-nowrap font-figures tracking-widest text-slate-900">{{ row.code }}</code>
              <p class="text-xs text-slate-500">{{ passContents(row.includesSheet, row.includesVideo, row.allowsDownload) }}</p>
              <p v-if="row.fromRequest || row.recipient" class="text-xs text-slate-500">
                <template v-if="row.fromRequest">De una solicitud</template><template v-if="row.fromRequest && row.recipient"> · </template><template v-if="row.recipient">para <EmailText :email="row.recipient" /></template>
              </p>
            </template>
            <template #club="{ row }">
              <p class="text-slate-900">{{ row.clubName }}</p>
              <p class="text-xs text-slate-500">{{ row.teamName }}</p>
            </template>
            <template #match="{ row }">
              <template v-if="row.match">
                <p class="text-slate-900">{{ fixture(row.match) }}</p>
                <p class="text-xs text-slate-500">{{ formatKickoff(row.match.kickoffAt) }}</p>
              </template>
              <span v-else class="text-slate-400">—</span>
            </template>
            <template #price="{ row }">{{ passPrice(row.priceCents, row.currency) }}</template>
            <template #status="{ row }">
              <Badge :tone="passTone[row.status]">{{ passStatusLabels[row.status] }}</Badge>
              <p class="mt-0.5 text-xs text-slate-500">{{ passOutcome(row) }}</p>
            </template>
            <template #paid="{ row }">
              <template v-if="row.paidCents !== null">
                <span class="whitespace-nowrap font-semibold tabular-nums text-slate-900">{{ money(row.paidCents, row.currency) }}</span>
                <p class="text-xs tabular-nums text-slate-500">
                  club <span class="whitespace-nowrap">{{ money(row.clubShareCents ?? 0, row.currency) }}</span> · plataforma <span class="whitespace-nowrap">{{ money(row.platformShareCents ?? 0, row.currency) }}</span>
                </p>
                <p class="text-xs text-slate-500">{{ providerLabel(row.provider) }}<template v-if="row.paymentReference"> · <span class="break-all font-figures">{{ row.paymentReference }}</span></template></p>
              </template>
              <span v-else class="text-xs text-slate-400">{{ row.priceCents === 0 ? 'Gratis' : 'Sin pagar' }}</span>
            </template>
          </FitTable>
          <p v-if="history.total > history.passes.length" class="mt-3 text-xs text-slate-500">
            Se ven los {{ history.passes.length.toLocaleString('es-ES') }} más recientes de {{ history.total.toLocaleString('es-ES') }}: acota por club o por fechas para ver el resto.
          </p>
        </section>
      </template>
    </template>

    <!-- Transacciones -->
    <template v-else>
      <LoadingState v-if="loading && !ledger" label="Cargando las transacciones" shape="table" />
      <template v-else-if="ledger">
        <div class="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Ventas" :value="ledger.salesCount" :hint="`Cobrado a compradores ${money(ledger.grossCents, ledger.currency)}`" />
          <StatCard label="Para los clubes" :value="money(ledger.clubCreditCents, ledger.currency)" :hint="`Ya cobrado por ellos ${money(ledger.paidOutCents, ledger.currency)}`" />
          <StatCard label="Saldo sin cobrar" :value="money(ledger.pendingBalanceCents, ledger.currency)" :hint="`De camino al banco ${money(ledger.inTransitCents, ledger.currency)}`" />
          <StatCard label="Para la plataforma" :value="money(ledger.platformCents, ledger.currency)" accent />
        </div>

        <section class="card">
          <p v-if="ledger.transactions.length === 0" class="text-sm text-slate-500">No hay transacciones con este filtro.</p>
          <FitTable v-else :columns="txColumns" :sort="txSort" :row-key="(transaction) => transaction.id" label="Columna por la que se ordenan las transacciones">
            <template #date="{ row }">{{ formatKickoff(row.occurredAt) }}</template>
            <template #kind="{ row }">
              <span class="flex flex-wrap gap-1">
                <Badge :tone="movementKindTone[row.kind]">{{ movementKindLabels[row.kind] }}</Badge>
                <Badge v-if="row.kind === 'Payout' && row.payoutStatus" :tone="payoutStatusTone[row.payoutStatus]">{{ payoutStatusLabels[row.payoutStatus] }}</Badge>
              </span>
            </template>
            <template #club="{ row }">{{ row.clubName }}</template>
            <template #concept="{ row }">
              <p class="text-slate-900">{{ row.description }}</p>
              <p v-if="row.passCode || row.actor" class="text-xs text-slate-500">
                <template v-if="row.passCode">Pase <code class="font-figures tracking-widest">{{ row.passCode }}</code></template><template v-if="row.passCode && row.actor"> · </template><template v-if="row.actor">{{ row.actor }}</template>
              </p>
              <p v-if="payoutNote(row)" class="text-xs text-slate-500">{{ payoutNote(row) }}</p>
            </template>
            <template #gross="{ row }">{{ row.grossCents ? money(row.grossCents, row.currency) : '—' }}</template>
            <template #clubCents="{ row }"><span :class="row.clubCents >= 0 ? 'text-success' : 'text-slate-700'">{{ signedMoney(row.clubCents, row.currency) }}</span></template>
            <template #platform="{ row }">{{ row.platformCents ? money(row.platformCents, row.currency) : '—' }}</template>
            <template #balance="{ row }">{{ money(row.clubBalanceAfterCents, row.currency) }}</template>
            <template #gateway="{ row }">
              {{ providerLabel(row.provider) }}
              <span v-if="row.reference ?? row.payoutReference" class="block break-all font-figures">{{ row.reference ?? row.payoutReference }}</span>
            </template>
          </FitTable>
          <p v-if="ledger.total > ledger.transactions.length" class="mt-3 text-xs text-slate-500">
            Se ven las {{ ledger.transactions.length.toLocaleString('es-ES') }} más recientes de {{ ledger.total.toLocaleString('es-ES') }}: acota por club o por fechas para ver el resto.
          </p>
        </section>
      </template>
    </template>
  </section>
</template>
