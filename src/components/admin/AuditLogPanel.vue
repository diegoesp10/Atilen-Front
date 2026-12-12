<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { AuditAction, AuditActorKind, AuditClubDto, AuditLogDto, AuditActionOptionDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import { AUDIT_PAGE_SIZE, actorKindOptions, auditTone, groupedActions, pageCount } from './audit';

/**
 * «Registro de actividad» del administrador: lo delicado que ha pasado en la plataforma (sus accesos y cambios, licencias,
 * pases y cobros, nombramientos, contraseñas y bajas), quién lo hizo y en qué club. Se busca en el servidor, por páginas.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const filters = reactive({
  from: null as string | null,
  to: null as string | null,
  action: null as AuditAction | null,
  actorKind: null as AuditActorKind | null,
  clubId: null as string | null,
});
const search = ref('');
const query = ref('');
const page = ref(1);

const log = shallowRef<AuditLogDto | null>(null);
// Las acciones y los clubes del desplegable no cambian con el filtro: se guardan de la primera respuesta.
const actions = shallowRef<AuditActionOptionDto[]>([]);
const clubs = shallowRef<AuditClubDto[]>([]);
// Las acciones del desplegable, agrupadas como llegan (groupedActions) y con su grupo de cabecera.
const actionOptions = computed(() => groupedActions(actions.value).flatMap((g) => g.options.map((o) => ({ value: o.value, label: o.label, group: g.label }))));
const clubOptions = computed(() => clubs.value.map((c) => ({ value: c.id, label: c.name })));
const loading = ref(false);
const error = ref<string | null>(null);
const invalidRange = computed(() => !!filters.from && !!filters.to && filters.to < filters.from);
const pages = computed(() => (log.value ? pageCount(log.value.total, log.value.pageSize) : 1));

let request = 0;
async function load() {
  if (invalidRange.value) return;
  const current = ++request;
  loading.value = true;
  error.value = null;
  try {
    const result = await adminApi.auditLog(props.token, {
      ...filters,
      from: filters.from || null,
      to: filters.to || null,
      q: query.value || null,
      page: page.value,
      pageSize: AUDIT_PAGE_SIZE,
    });
    if (current !== request) return;
    log.value = result;
    actions.value = result.actions;
    clubs.value = result.clubs;
  } catch (e) {
    if (current !== request) return;
    if (e instanceof ApiError && e.status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
  } finally {
    if (current === request) loading.value = false;
  }
}

// El texto se busca al dejar de escribir; cualquier filtro nuevo vuelve a la primera página.
let typing: ReturnType<typeof setTimeout> | null = null;
watch(search, (text) => {
  if (typing) clearTimeout(typing);
  typing = setTimeout(() => (query.value = text.trim()), 300);
});
onBeforeUnmount(() => {
  if (typing) clearTimeout(typing);
});
watch(
  () => [filters.from, filters.to, filters.action, filters.actorKind, filters.clubId, query.value],
  () => {
    if (page.value === 1) void load();
    else page.value = 1;
  },
);
watch(page, () => void load());
onMounted(load);

const hasFilters = computed(() => !!(filters.from || filters.to || filters.action || filters.actorKind || filters.clubId || search.value));
function clearFilters() {
  Object.assign(filters, { from: null, to: null, action: null, actorKind: null, clubId: null });
  search.value = '';
}
</script>

<template>
  <section class="space-y-6">
    <div class="card space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex min-w-0 items-center gap-1">
          <h2 class="font-semibold text-slate-900">Registro de actividad</h2>
          <InfoTip label="Qué queda en el registro">
            Lo delicado que pasa en la plataforma: tus accesos (también los fallidos) y cada cambio que haces aquí; las altas,
            renovaciones y cobros de las licencias; los pases dados, retirados y canjeados, sus precios y los cobros de los
            clubes; los nombramientos de técnicos y los equipos de cada club; los cambios de contraseña y las bajas. Se guarda
            dos años; lo de las bajas, cinco. No guarda lo que se escribe en los formularios, solo qué se hizo.
          </InfoTip>
        </div>
        <button type="button" class="btn-ghost btn-sm" :disabled="loading" @click="load"><Icon icon="rotate-right" class="mr-1.5 h-3 w-3" />Actualizar</button>
      </div>
      <div class="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
        <label class="max-[374px]:col-span-2 sm:w-40">
          <span class="label">Desde</span>
          <input v-model.lazy="filters.from" type="date" class="input" :max="filters.to ?? undefined" />
        </label>
        <label class="max-[374px]:col-span-2 sm:w-40">
          <span class="label">Hasta</span>
          <input v-model.lazy="filters.to" type="date" class="input" :min="filters.from ?? undefined" :aria-invalid="invalidRange" />
        </label>
        <div class="col-span-2 min-w-0 sm:w-56">
          <label class="label" for="audit-action">Qué</label>
          <SearchSelect id="audit-action" placeholder="Todo" :model-value="filters.action" :options="actionOptions" clearable @update:model-value="filters.action = ($event as AuditAction | null)" />
        </div>
        <div class="col-span-2 min-w-0 sm:w-44">
          <label class="label" for="audit-actor">Quién</label>
          <SearchSelect id="audit-actor" placeholder="Cualquiera" :model-value="filters.actorKind" :options="actorKindOptions" clearable @update:model-value="filters.actorKind = ($event as AuditActorKind | null)" />
        </div>
        <div class="col-span-2 min-w-0 sm:min-w-56 sm:flex-1">
          <label class="label" for="audit-club">Club</label>
          <SearchSelect id="audit-club" placeholder="Todos los clubes" :model-value="filters.clubId" :options="clubOptions" clearable @update:model-value="filters.clubId = ($event as string | null)" />
        </div>
        <label class="col-span-2 min-w-0 sm:min-w-56 sm:flex-1">
          <span class="label">Texto</span>
          <input v-model="search" type="search" autocomplete="off" maxlength="100" placeholder="En el resumen, el autor o el detalle" class="input" />
        </label>
        <button v-if="hasFilters" type="button" class="btn-ghost btn-sm col-span-2 justify-self-start" @click="clearFilters">Quitar filtros</button>
      </div>
      <p v-if="invalidRange" class="text-xs text-danger">«Hasta» no puede ser antes que «Desde».</p>
    </div>

    <Alert v-if="error" kind="error">{{ error }}</Alert>

    <LoadingState v-if="loading && !log" label="Cargando el registro" shape="list" />
    <section v-else-if="log" class="card">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-500">
          {{ log.total.toLocaleString('es-ES') }} {{ log.total === 1 ? 'entrada' : 'entradas' }}<template v-if="hasFilters"> con este filtro</template>
        </p>
        <p v-if="loading" class="text-xs text-slate-500" role="status">Actualizando…</p>
      </div>
      <p v-if="log.entries.length === 0" class="text-sm text-slate-500">
        {{ hasFilters ? 'No hay nada con este filtro.' : 'Todavía no ha pasado nada que se anote.' }}
      </p>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="entry in log.entries" :key="entry.id" class="space-y-1 py-3 first:pt-0 last:pb-0">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge :tone="auditTone(entry.action)">{{ entry.actionLabel }}</Badge>
            <time class="text-xs whitespace-nowrap text-slate-500" :datetime="entry.occurredAt">{{ formatKickoff(entry.occurredAt) }}</time>
          </div>
          <p class="text-sm break-words text-slate-900">{{ entry.summary }}</p>
          <p class="text-xs break-words text-slate-500">
            {{ entry.actorName }}<template v-if="entry.actorKind !== 'Admin' && entry.actorKind !== 'System'"> · {{ entry.actorKindLabel.toLowerCase() }}</template><template v-if="entry.clubName && entry.clubName !== entry.actorName"> · {{ entry.clubName }}</template>
          </p>
          <p v-if="entry.detail" class="font-figures text-xs break-all text-slate-500">{{ entry.detail }}</p>
        </li>
      </ul>
      <nav v-if="pages > 1" class="mt-4 flex flex-wrap items-center justify-between gap-2" aria-label="Páginas del registro">
        <button type="button" class="btn-ghost btn-sm" :disabled="loading || page <= 1" @click="page--"><Icon icon="chevron-left" class="mr-1.5 h-3 w-3" />Más recientes</button>
        <p class="text-xs text-slate-500">Página {{ page }} de {{ pages }}</p>
        <button type="button" class="btn-ghost btn-sm" :disabled="loading || page >= pages" @click="page++">Más antiguas<Icon icon="chevron-right" class="ml-1.5 h-3 w-3" /></button>
      </nav>
    </section>
  </section>
</template>
