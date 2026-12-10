<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { Community, FederationDto, FederationsDto } from '@/types/federations';
import { formatKickoff } from '@/utils/format';

/**
 * Los correos de las federaciones: la Federación Nacional (RFEF), siempre a la vista, y la de cada comunidad autónoma
 * (las diecisiete y Ceuta y Melilla), que se elige en el desplegable; al entrar, Asturias. Adonde la app manda los cambios de
 * horario que acuerdan dos clubes: la nacional para las ligas nacionales y la de la comunidad para las autonómicas.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const NATIONAL = 'national';
const DEFAULT_COMMUNITY: Community = 'Asturias';

const federations = ref<FederationsDto | null>(null);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const saving = ref<string | null>(null);
const selected = ref<Community>(DEFAULT_COMMUNITY);
const drafts = reactive<Record<string, { email: string; attention: string }>>({});

const keyOf = (f: FederationDto) => f.community ?? NATIONAL;

function fill(dto: FederationsDto) {
  federations.value = dto;
  for (const f of [dto.national, ...dto.communities]) drafts[keyOf(f)] = { email: f.email ?? '', attention: f.attention ?? '' };
}

async function guard<T>(action: () => Promise<T>): Promise<T | undefined> {
  try {
    error.value = null;
    return await action();
  } catch (e) {
    if ((e as { status?: number }).status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
    return undefined;
  }
}

async function load() {
  const dto = await guard(() => adminApi.federations(props.token));
  if (dto) fill(dto);
}

const community = computed(() => federations.value?.communities.find((f) => f.community === selected.value) ?? null);
const withEmail = computed(() => federations.value?.communities.filter((f) => f.email).length ?? 0);

const options = computed<SelectOption[]>(() =>
  (federations.value?.communities ?? []).map((f) => ({
    value: f.community!,
    label: f.name,
    hint: f.email ? 'con correo' : 'sin correo',
    icon: 'envelope',
    iconClass: f.email ? 'bg-success-soft text-success-strong' : 'bg-slate-100 text-slate-400',
  })),
);

function pick(value: string | number | null) {
  if (typeof value === 'string') selected.value = value as Community;
}

const changed = (f: FederationDto) => {
  const draft = drafts[keyOf(f)];
  return !!draft && (draft.email.trim() !== (f.email ?? '') || draft.attention.trim() !== (f.attention ?? ''));
};

async function save(f: FederationDto, remove = false) {
  const draft = drafts[keyOf(f)];
  if (!draft) return;
  saving.value = keyOf(f);
  notice.value = null;
  const email = remove ? null : draft.email.trim() || null;
  const dto = await guard(() => adminApi.setFederation(props.token, f.community, email, remove ? null : draft.attention.trim() || null));
  saving.value = null;
  if (!dto) return;
  fill(dto);
  const who = f.community ? `la federación de ${f.name}` : 'la Federación Nacional';
  notice.value = email ? `Guardado el correo de ${who}.` : `${who.charAt(0).toUpperCase()}${who.slice(1)} se queda sin correo.`;
}

onMounted(load);
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="text-base font-semibold text-slate-900">Correos de las federaciones</h2>
      <InfoTip label="Para qué sirven los correos de las federaciones">
        Cuando los dos clubes de un partido acuerdan otra fecha y hora, la app manda el acuerdo a la federación de su liga: a la
        Federación Nacional si es una liga nacional y a la de la comunidad si es autonómica, con copia a los dos clubes y con las
        respuestas dirigidas a ellos. Los mensajes que se escriben los clubes no se mandan. Sin correo, los clubes imprimen el
        acuerdo y lo presentan ellos. Cada equipo ve en la app la Federación Nacional y la de su comunidad.
      </InfoTip>
    </div>

    <Alert v-if="error" kind="error" class="mt-4">{{ error }}</Alert>
    <Alert v-if="notice" kind="success" class="mt-4">{{ notice }}</Alert>
    <LoadingState v-if="!federations && !error" label="Cargando las federaciones" shape="list" :count="4" class="mt-4" />

    <template v-if="federations">
      <!-- La Federación Nacional, siempre a la vista -->
      <div class="mt-4">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-sm font-semibold text-slate-900">{{ federations.national.name }}</h3>
          <Badge :tone="federations.national.email ? 'green' : 'slate'">{{ federations.national.email ? 'Con correo' : 'Sin correo' }}</Badge>
          <span v-if="federations.national.updatedAt" class="text-xs text-slate-500">Cambiado el {{ formatKickoff(federations.national.updatedAt) }}</span>
        </div>
        <form v-if="drafts[NATIONAL]" class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end" @submit.prevent="save(federations.national)">
          <label class="block min-w-0">
            <span class="label">Correo</span>
            <input v-model="drafts[NATIONAL]!.email" type="email" class="input" maxlength="256" placeholder="competiciones@rfef.es" autocomplete="off" />
          </label>
          <label class="block min-w-0">
            <span class="label">A la atención de <span class="font-normal text-slate-500">(opcional)</span></span>
            <input v-model="drafts[NATIONAL]!.attention" type="text" class="input" maxlength="120" placeholder="Comité de Competición" autocomplete="off" />
          </label>
          <div class="flex flex-wrap gap-2">
            <button type="submit" class="btn-primary btn-sm" :disabled="saving !== null || !changed(federations.national)">
              <span v-if="saving === NATIONAL" class="busy-spinner mr-1.5 h-3 w-3" aria-hidden="true" />Guardar
            </button>
            <button v-if="federations.national.email" type="button" class="btn-ghost btn-sm" :disabled="saving !== null" @click="save(federations.national, true)">Quitar</button>
          </div>
        </form>
      </div>

      <!-- La de cada comunidad: se elige en el desplegable -->
      <div class="mt-5 border-t border-line pt-5">
        <div class="flex flex-wrap items-end gap-x-4 gap-y-2">
          <label class="block w-full min-w-0 sm:w-72">
            <span class="label">Federación de la comunidad</span>
            <SearchSelect
              id="federation-community"
              :model-value="selected"
              :options="options"
              aria-label="Comunidad autónoma"
              hint-as-description
              @update:model-value="pick"
            />
          </label>
          <p class="pb-2 text-xs text-slate-500">{{ withEmail }} de {{ federations.communities.length }} con correo</p>
        </div>

        <template v-if="community">
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <h3 class="text-sm font-semibold text-slate-900">{{ community.name }}</h3>
            <Badge :tone="community.email ? 'green' : 'slate'">{{ community.email ? 'Con correo' : 'Sin correo' }}</Badge>
            <span v-if="community.updatedAt" class="text-xs text-slate-500">Cambiado el {{ formatKickoff(community.updatedAt) }}</span>
          </div>
          <form v-if="drafts[selected]" :key="selected" class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end" @submit.prevent="save(community)">
            <label class="block min-w-0">
              <span class="label">Correo</span>
              <input v-model="drafts[selected]!.email" type="email" class="input" maxlength="256" placeholder="competicion@federacion.es" autocomplete="off" />
            </label>
            <label class="block min-w-0">
              <span class="label">A la atención de <span class="font-normal text-slate-500">(opcional)</span></span>
              <input v-model="drafts[selected]!.attention" type="text" class="input" maxlength="120" placeholder="Comité de Competición" autocomplete="off" />
            </label>
            <div class="flex flex-wrap gap-2">
              <button type="submit" class="btn-primary btn-sm" :disabled="saving !== null || !changed(community)">
                <span v-if="saving === selected" class="busy-spinner mr-1.5 h-3 w-3" aria-hidden="true" />Guardar
              </button>
              <button v-if="community.email" type="button" class="btn-ghost btn-sm" :disabled="saving !== null" @click="save(community, true)">Quitar</button>
            </div>
          </form>
        </template>
      </div>
    </template>
  </section>
</template>

