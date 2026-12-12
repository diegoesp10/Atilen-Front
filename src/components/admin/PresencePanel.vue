<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import EmailText from '@/components/ui/EmailText.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import FitTable from '@/components/ui/FitTable.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { FitColumn } from '@/components/ui/table';
import { useSort } from '@/composables/useSort';
import type { AccountType, PresenceOverviewDto, PresenceSessionDto } from '@/types/api';
import { accountTypeLabels, formatTime } from '@/utils/format';

/**
 * Gente en sesión: las cuentas (club, cuerpo técnico y jugadores) con la web abierta, solo para verlo. Cada inicio de
 * sesión es una fila, con la página en la que está, el dispositivo y su última señal; se actualiza sola cada 10 segundos
 * y busca por nombre, email o equipo en la API (con mucha gente conectada no se trae la lista entera).
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const REFRESH_MS = 10_000;

const data = ref<PresenceOverviewDto | null>(null);
const error = ref<string | null>(null);
const query = ref('');
const type = ref<AccountType | 'all'>('all');
const status = ref<'all' | 'online' | 'idle'>('all');
const now = ref(Date.now());
let poll: ReturnType<typeof setTimeout> | null = null;
let typing: ReturnType<typeof setTimeout> | null = null;
let tick: ReturnType<typeof setInterval> | null = null;
// Tras salir del panel no se programa nada más, aunque quede una respuesta en camino.
let disposed = false;

async function load() {
  if (poll) clearTimeout(poll);
  try {
    data.value = await adminApi.presence(props.token, query.value.trim());
    error.value = null;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      emit('unauthorized');
      return;
    }
    error.value = errorMessage(e);
  }
  if (!disposed && !document.hidden) poll = setTimeout(() => void load(), REFRESH_MS);
}

watch(query, () => {
  if (typing) clearTimeout(typing);
  typing = setTimeout(() => void load(), 300);
});

function onVisibility() {
  if (document.hidden) {
    if (poll) clearTimeout(poll);
  } else {
    void load();
  }
}

onMounted(() => {
  void load();
  tick = setInterval(() => { now.value = Date.now(); }, 1_000);
  document.addEventListener('visibilitychange', onVisibility);
});
onBeforeUnmount(() => {
  disposed = true;
  if (poll) clearTimeout(poll);
  if (typing) clearTimeout(typing);
  if (tick) clearInterval(tick);
  document.removeEventListener('visibilitychange', onVisibility);
});

const sessions = computed(() =>
  (data.value?.sessions ?? []).filter((s) => (type.value === 'all' || s.accountType === type.value) && (status.value === 'all' || s.status === status.value)),
);

const typeFilters = computed(() => [
  { value: 'all' as const, label: 'Todos', count: (data.value?.online ?? 0) + (data.value?.idle ?? 0) },
  { value: 'Club' as const, label: 'Clubes', count: data.value?.clubs ?? 0 },
  { value: 'Coach' as const, label: 'Cuerpo técnico', count: data.value?.coaches ?? 0 },
  { value: 'Player' as const, label: 'Jugadores', count: data.value?.players ?? 0 },
]);
const statusFilters = [
  { value: 'all' as const, label: 'Todos los estados' },
  { value: 'online' as const, label: 'En línea' },
  { value: 'idle' as const, label: 'Inactivos' },
];
const typeTone: Record<AccountType, 'amber' | 'blue' | 'green'> = { Club: 'amber', Coach: 'blue', Player: 'green' };

function ago(iso: string) {
  const seconds = Math.max(0, Math.round((now.value - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `hace ${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  return `hace ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

const isOnline = (session: PresenceSessionDto) => session.status === 'online';

type SortKey = 'status' | 'name' | 'type' | 'teams' | 'path' | 'device' | 'started' | 'lastSeen';
const sort = useSort<PresenceSessionDto, SortKey>(
  sessions,
  {
    status: (s) => (isOnline(s) ? 'En línea' : 'Inactivo'),
    name: (s) => s.name,
    type: (s) => accountTypeLabels[s.accountType],
    teams: (s) => s.teams,
    path: (s) => s.path,
    device: (s) => s.device,
    started: (s) => Date.parse(s.startedAt),
    lastSeen: (s) => Date.parse(s.lastSeenAt),
  },
  'lastSeen',
  { ascendingFirst: ['status', 'name', 'type', 'teams', 'path', 'device'] },
);
const columns: FitColumn<SortKey>[] = [
  { key: 'status', label: 'Estado', kind: 'text', bare: true, inline: true, class: 'whitespace-nowrap' },
  { key: 'name', label: 'Cuenta', kind: 'text', bare: true },
  { key: 'type', label: 'Tipo', kind: 'text', bare: true, class: 'whitespace-nowrap' },
  { key: 'teams', label: 'Equipos', kind: 'text', class: 'text-xs text-slate-600' },
  { key: 'path', label: 'Página', kind: 'text', class: 'min-w-40 text-xs' },
  { key: 'device', label: 'Dispositivo', kind: 'text', class: 'text-xs text-slate-600' },
  { key: 'started', label: 'Desde', title: 'Inicio de sesión', kind: 'date', align: 'right', inline: true, class: 'text-xs whitespace-nowrap text-slate-600' },
  { key: 'lastSeen', label: 'Última señal', kind: 'date', align: 'right', inline: true, class: 'text-xs whitespace-nowrap tabular-nums text-slate-600' },
];
</script>

<template>
  <div class="space-y-6">
    <Alert v-if="error" kind="error">{{ error }}</Alert>
    <LoadingState v-if="!data && !error" label="Cargando quién está conectado" shape="page" />

    <template v-if="data">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div class="card py-4">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span class="relative flex h-2.5 w-2.5 shrink-0"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" /><span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" /></span>
            En línea
          </p>
          <p class="mt-1 font-figures text-3xl font-extrabold tabular-nums text-slate-900">{{ data.online }}</p>
        </div>
        <div class="card py-4">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><span class="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-400" />Inactivos</p>
          <p class="mt-1 font-figures text-3xl font-extrabold tabular-nums text-slate-900">{{ data.idle }}</p>
        </div>
        <div class="card py-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Clubes</p>
          <p class="mt-1 font-figures text-3xl font-extrabold tabular-nums text-slate-900">{{ data.clubs }}</p>
        </div>
        <div class="card py-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Cuerpo técnico</p>
          <p class="mt-1 font-figures text-3xl font-extrabold tabular-nums text-slate-900">{{ data.coaches }}</p>
        </div>
        <div class="card py-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Jugadores</p>
          <p class="mt-1 font-figures text-3xl font-extrabold tabular-nums text-slate-900">{{ data.players }}</p>
        </div>
      </div>

      <section class="card">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="font-semibold text-slate-900">Gente en sesión</h2>
            <p class="text-xs text-slate-500">
              Cuentas con la web abierta en los últimos 30 minutos. En línea: con señales en los últimos 2,5 minutos. Se actualiza sola cada 10 segundos.
            </p>
          </div>
          <label class="relative w-full sm:w-80">
            <span class="sr-only">Buscar por nombre, email o equipo</span>
            <Icon icon="magnifying-glass" class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input v-model="query" type="search" class="input pl-9" placeholder="Nombre, email o equipo" autocomplete="off" />
          </label>
        </div>

        <div class="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <ChoiceToggle v-model="type" :options="typeFilters" label="Tipo de cuenta" size="xs" min-item="6rem" />
          <ChoiceToggle v-model="status" :options="statusFilters" label="Estado" size="xs" min-item="6rem" />
        </div>

        <EmptyState v-if="sessions.length === 0" class="mt-4" icon="users" compact>
          {{ query.trim() || type !== 'all' || status !== 'all' ? 'Nadie coincide con la búsqueda.' : 'Nadie tiene la web abierta con su cuenta ahora mismo.' }}
        </EmptyState>

        <FitTable
          v-else
          :columns="columns"
          :sort="sort"
          :row-key="(session) => session.sessionId"
          label="Columna por la que se ordena la gente en sesión"
          class="mt-4 max-h-[70vh]"
        >
          <template #status="{ row }">
            <span class="inline-flex items-center gap-2 text-xs font-medium" :class="isOnline(row) ? 'text-success' : 'text-slate-500'">
              <span class="h-2 w-2 rounded-full" :class="isOnline(row) ? 'bg-success' : 'bg-slate-400'" />
              {{ isOnline(row) ? 'En línea' : 'Inactivo' }}
            </span>
          </template>
          <template #name="{ row }">
            <span class="block break-words font-medium text-slate-900">{{ row.name }}</span>
            <EmailText v-if="row.email" :email="row.email" class="block text-xs text-slate-500" />
          </template>
          <template #type="{ row }"><Badge :tone="typeTone[row.accountType]">{{ accountTypeLabels[row.accountType] }}</Badge></template>
          <template #teams="{ row }">{{ row.teams ?? '—' }}</template>
          <template #path="{ row }">
            <RouterLink v-if="row.path" :to="row.path" class="tap-target text-accent-400 [overflow-wrap:anywhere] hover:underline">{{ row.path }}</RouterLink>
            <span v-else class="text-slate-400">—</span>
          </template>
          <template #device="{ row }">{{ row.device }}</template>
          <template #started="{ row }"><span :title="ago(row.startedAt)">{{ formatTime(row.startedAt) }}</span></template>
          <template #lastSeen="{ row }">{{ ago(row.lastSeenAt) }}</template>
        </FitTable>

        <p class="mt-3 text-xs text-slate-500">
          Cada inicio de sesión es una fila: la misma cuenta en dos dispositivos sale dos veces. No se guarda nada: la lista vive en memoria de la API.
          <template v-if="data.matching > data.sessions.length"> Se muestran las {{ data.sessions.length }} más recientes de {{ data.matching }}.</template>
        </p>
      </section>
    </template>
  </div>
</template>
