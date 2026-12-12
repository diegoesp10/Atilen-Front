<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import Modal from '@/components/ui/Modal.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn } from '@/components/ui/table';
import { confirmDialog } from '@/composables/useConfirm';
import { useSort } from '@/composables/useSort';
import type { AdminCookieDto, AdminCookiePolicyDto, CookieCategory, CookieStorage, UpsertCookieRequest } from '@/types/api';
import { formatKickoff } from '@/utils/format';

/**
 * Catálogo de cookies de la base de datos (lo que explican la política y «Preferencias de cookies») y versión de la política:
 * publicar una nueva vuelve a pedir el consentimiento a todos. Solo aquí se ven los nombres técnicos; la política pública
 * explica cada dato sin nombrarlo.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const policy = ref<AdminCookiePolicyDto | null>(null);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const busy = ref(false);
const editing = ref<AdminCookieDto | null>(null);
const formOpen = ref(false);
const categoryOptions: { value: UpsertCookieRequest['category']; label: string }[] = [
  { value: 'Necessary', label: 'Necesaria (exenta)' },
  { value: 'Preferences', label: 'Preferencias (exenta)' },
  { value: 'Analytics', label: 'Analítica (con consentimiento)' },
];
const storageOptions: { value: UpsertCookieRequest['storage']; label: string }[] = [
  { value: 'LocalStorage', label: 'Almacenamiento local' },
  { value: 'SessionStorage', label: 'Almacenamiento de sesión' },
  { value: 'Cookie', label: 'Cookie' },
  { value: 'ServiceWorker', label: 'Service worker' },
  { value: 'PushSubscription', label: 'Suscripción push' },
];
const form = reactive<UpsertCookieRequest>({ name: '', category: 'Necessary', storage: 'LocalStorage', provider: 'Atilen', purpose: '', duration: '', sortOrder: 10 });
const newVersion = ref('');

const categoryLabels: Record<CookieCategory, string> = { Necessary: 'Necesaria', Preferences: 'Preferencias', Analytics: 'Analítica' };
const categoryTone: Record<CookieCategory, 'green' | 'blue' | 'amber'> = { Necessary: 'green', Preferences: 'blue', Analytics: 'amber' };
const storageLabels: Record<CookieStorage, string> = { Cookie: 'Cookie', LocalStorage: 'Local', SessionStorage: 'Sesión', ServiceWorker: 'Service worker', PushSubscription: 'Push' };
const categoryOrder: Record<CookieCategory, number> = { Necessary: 0, Preferences: 1, Analytics: 2 };

// Empieza como el catálogo de la API: por categoría y, dentro de cada una, por su orden.
const cookies = computed(() => policy.value?.cookies ?? []);
type SortKey = 'name' | 'category' | 'storage' | 'purpose' | 'duration';
const sort = useSort<AdminCookieDto, SortKey>(
  cookies,
  {
    name: (c) => c.name,
    category: (c) => categoryOrder[c.category],
    storage: (c) => storageLabels[c.storage],
    purpose: (c) => c.purpose,
    duration: (c) => c.duration,
  },
  'category',
  { desc: false, ascendingFirst: ['name', 'category', 'storage', 'purpose', 'duration'] },
);
const columns: FitColumn<SortKey, 'actions'>[] = [
  { key: 'name', label: 'Nombre', kind: 'text', bare: true, class: 'font-mono text-xs text-slate-800 [overflow-wrap:anywhere]' },
  { key: 'category', label: 'Categoría', kind: 'text', bare: true, inline: true },
  { key: 'storage', label: 'Dónde', kind: 'text', inline: true, class: 'text-xs text-slate-600' },
  { key: 'purpose', label: 'Finalidad', kind: 'text', bare: true, class: 'min-w-48 text-xs text-slate-600' },
  { key: 'duration', label: 'Duración', kind: 'text', class: 'text-xs text-slate-600' },
  { key: 'actions', label: 'Acciones', fixed: true, hidden: true, bare: true, align: 'right', class: 'whitespace-nowrap' },
];

async function guard<T>(action: () => Promise<T>): Promise<T | undefined> {
  busy.value = true;
  try {
    error.value = null;
    return await action();
  } catch (e) {
    if ((e as { status?: number }).status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
    return undefined;
  } finally {
    busy.value = false;
  }
}

async function load() {
  const result = await guard(() => adminApi.cookies(props.token));
  if (result) {
    policy.value = result;
    newVersion.value = new Date().toISOString().slice(0, 10);
  }
}

function openForm(cookie: AdminCookieDto | null) {
  editing.value = cookie;
  Object.assign(form, cookie
    ? { name: cookie.name, category: cookie.category, storage: cookie.storage, provider: cookie.provider, purpose: cookie.purpose, duration: cookie.duration, sortOrder: cookie.sortOrder }
    : { name: '', category: 'Necessary', storage: 'LocalStorage', provider: 'Atilen', purpose: '', duration: '', sortOrder: 10 });
  formOpen.value = true;
}

async function save() {
  const body = { ...form };
  const result = await guard(() => (editing.value ? adminApi.updateCookie(props.token, editing.value.id, body) : adminApi.createCookie(props.token, body)));
  if (result) {
    policy.value = result;
    formOpen.value = false;
    notice.value = body.category === 'Analytics' && !editing.value
      ? 'Cookie de analítica añadida: publica una versión nueva para volver a pedir el consentimiento.'
      : 'Catálogo guardado.';
  }
}

async function remove(cookie: AdminCookieDto) {
  if (!(await confirmDialog({ title: `Quitar ${cookie.name}`, message: 'Deja de aparecer en la política de cookies y en «Preferencias de cookies».', confirmLabel: 'Quitar', danger: true }))) return;
  const result = await guard(() => adminApi.deleteCookie(props.token, cookie.id));
  if (result) policy.value = result;
}

async function publish() {
  if (!(await confirmDialog({
    title: `Publicar la versión ${newVersion.value}`,
    message: 'El aviso de cookies volverá a salir a todos y la analítica se parará hasta que cada visitante elija de nuevo.',
    confirmLabel: 'Publicar',
  }))) return;
  const result = await guard(() => adminApi.publishCookiePolicy(props.token, newVersion.value.trim()));
  if (result) {
    policy.value = result;
    notice.value = `Versión ${result.version} publicada.`;
  }
}

onMounted(load);
</script>

<template>
  <section class="space-y-6">
    <Alert v-if="error" kind="error">{{ error }}</Alert>
    <Alert v-if="notice" kind="success">{{ notice }}</Alert>

    <div v-if="policy" class="card">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-semibold text-slate-900">Política de cookies</h2>
          <p class="text-xs text-slate-500">Versión <strong>{{ policy.version }}</strong> · publicada {{ formatKickoff(policy.updatedAt) }}. Los consentimientos solo valen para la versión con la que se dieron.</p>
        </div>
        <form class="flex flex-wrap items-end gap-2" @submit.prevent="publish">
          <label class="min-w-0 flex-1 basis-36 sm:w-40 sm:flex-none">
            <span class="label">Nueva versión</span>
            <input v-model="newVersion" type="text" maxlength="40" required class="input" />
          </label>
          <button type="submit" class="btn-secondary" :disabled="busy || !newVersion.trim() || newVersion.trim() === policy.version">Publicar</button>
        </form>
      </div>
    </div>

    <div v-if="policy" class="card">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="font-semibold text-slate-900">Catálogo</h2>
        <button type="button" class="btn-primary" @click="openForm(null)"><Icon icon="plus" class="h-3.5 w-3.5" /> Añadir</button>
      </div>
      <FitTable :columns="columns" :sort="sort" :row-key="(cookie) => cookie.id" label="Columna por la que se ordena el catálogo">
        <template #name="{ row }">{{ row.name }}</template>
        <template #category="{ row }"><Badge :tone="categoryTone[row.category]">{{ categoryLabels[row.category] }}</Badge></template>
        <template #storage="{ row }">{{ storageLabels[row.storage] }}</template>
        <template #purpose="{ row }">{{ row.purpose }}</template>
        <template #duration="{ row }">{{ row.duration }}</template>
        <template #actions="{ row }">
          <button type="button" class="btn-ghost text-xs" @click="openForm(row)">Editar</button>
          <button type="button" class="btn-ghost-danger text-xs" @click="remove(row)">Quitar</button>
        </template>
      </FitTable>
    </div>

    <Modal :open="formOpen" :title="editing ? `Editar ${editing.name}` : 'Añadir al catálogo'" size="md" @close="formOpen = false">
      <form class="space-y-3" @submit.prevent="save">
        <label class="block">
          <span class="label">Nombre (clave en el navegador)</span>
          <input v-model="form.name" type="text" maxlength="100" required :disabled="!!editing" class="input font-mono" />
        </label>
        <div>
          <span class="label">Categoría</span>
          <ChoiceToggle v-model="form.category" :options="categoryOptions" label="Categoría" min-item="8rem" />
        </div>
        <div>
          <span class="label">Dónde se guarda</span>
          <ChoiceToggle v-model="form.storage" :options="storageOptions" label="Dónde se guarda" min-item="8rem" />
        </div>
        <label class="block">
          <span class="label">Finalidad</span>
          <textarea v-model="form.purpose" maxlength="500" required rows="3" class="input" />
        </label>
        <div class="grid grid-cols-3 gap-3">
          <label class="col-span-2">
            <span class="label">Duración</span>
            <input v-model="form.duration" type="text" maxlength="100" required class="input" />
          </label>
          <label>
            <span class="label">Orden</span>
            <input v-model.number="form.sortOrder" type="number" min="0" max="1000" class="input" />
          </label>
        </div>
        <label class="block">
          <span class="label">Responsable</span>
          <input v-model="form.provider" type="text" maxlength="100" required class="input" />
        </label>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-ghost" @click="formOpen = false">Cancelar</button>
          <button type="submit" class="btn-primary" :disabled="busy">Guardar</button>
        </div>
      </form>
    </Modal>
  </section>
</template>
