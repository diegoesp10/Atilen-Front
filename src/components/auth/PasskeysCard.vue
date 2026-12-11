<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { confirmDialog } from '@/composables/useConfirm';
import type { PasskeyDto } from '@/types/api';
import { formatDate } from '@/utils/format';
import { PASSWORD_MAX_LENGTH } from '@/utils/password';
import { createPasskey, passkeyError, passkeysSupported, suggestedPasskeyName } from '@/utils/passkeys';

/**
 * Entrar con huella o cara (passkeys), opcional: los dispositivos de la cuenta, dar de alta este (con la contraseña, porque
 * quien tenga la passkey entrará sin ella), cambiarles el nombre y quitarlos. Lo biométrico se queda en el dispositivo.
 */
const MAX_PASSKEYS = 10;
const NAME_MAX_LENGTH = 60;

const supported = passkeysSupported();
const passkeys = shallowRef<PasskeyDto[] | null>(null);
const loadError = ref<string | null>(null);

const adding = ref(false);
const form = reactive({ password: '', name: '' });
const saving = ref(false);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});
const added = ref<string | null>(null);
const passwordInput = ref<HTMLInputElement | null>(null);

const editingId = ref<string | null>(null);
const editName = ref('');
const busyId = ref<string | null>(null);
const rowError = ref<string | null>(null);

const full = computed(() => (passkeys.value?.length ?? 0) >= MAX_PASSKEYS);

async function load() {
  loadError.value = null;
  try {
    passkeys.value = await api.passkeys.list();
  } catch (e) {
    loadError.value = errorMessage(e);
  }
}
onMounted(load);

function clearMessages() {
  error.value = null;
  notice.value = null;
  fieldErrors.value = {};
  added.value = null;
  rowError.value = null;
}

async function openForm() {
  clearMessages();
  Object.assign(form, { password: '', name: suggestedPasskeyName() });
  adding.value = true;
  await nextTick();
  passwordInput.value?.focus();
}

function closeForm() {
  adding.value = false;
  Object.assign(form, { password: '', name: '' });
  fieldErrors.value = {};
}

async function add() {
  if (!form.password || saving.value) return;
  clearMessages();
  saving.value = true;
  try {
    const { challengeId, options } = await api.passkeys.registrationOptions(form.password);
    const credential = await createPasskey(options);
    const passkey = await api.passkeys.register({ challengeId, credential, name: form.name.trim() || null });
    passkeys.value = [passkey, ...(passkeys.value ?? []).filter((p) => p.id !== passkey.id)];
    added.value = passkey.name;
    closeForm();
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
      fieldErrors.value = e.fieldErrors;
      return;
    }
    const failure = passkeyError(e, 'create');
    if (failure) error.value = errorMessage(failure);
    else notice.value = 'No se ha añadido: se ha cancelado o ha pasado el tiempo. Vuelve a intentarlo cuando quieras.';
    if (e instanceof ApiError && e.code === 'auth.passkey_limit') await load();
  } finally {
    saving.value = false;
  }
}

function startRename(passkey: PasskeyDto) {
  clearMessages();
  editingId.value = passkey.id;
  editName.value = passkey.name;
}

async function rename(passkey: PasskeyDto) {
  const name = editName.value.trim();
  if (name === passkey.name) {
    editingId.value = null;
    return;
  }
  busyId.value = passkey.id;
  rowError.value = null;
  try {
    const renamed = await api.passkeys.rename(passkey.id, name || null);
    passkeys.value = (passkeys.value ?? []).map((p) => (p.id === renamed.id ? renamed : p));
    editingId.value = null;
  } catch (e) {
    rowError.value = errorMessage(e);
    if (e instanceof ApiError && e.status === 404) await load();
  } finally {
    busyId.value = null;
  }
}

async function remove(passkey: PasskeyDto) {
  clearMessages();
  const ok = await confirmDialog({
    title: `¿Quitar «${passkey.name}»?`,
    message: passkey.synced
      ? 'Dejará de entrar con huella o cara en ese dispositivo y en los demás donde esté sincronizada esa llave. Con tu email y tu contraseña sigues entrando como siempre.'
      : 'Ese dispositivo dejará de entrar con huella o cara. Con tu email y tu contraseña sigues entrando como siempre.',
    confirmLabel: 'Quitar',
    danger: true,
  });
  if (!ok) return;
  busyId.value = passkey.id;
  try {
    await api.passkeys.remove(passkey.id);
    passkeys.value = (passkeys.value ?? []).filter((p) => p.id !== passkey.id);
  } catch (e) {
    rowError.value = errorMessage(e);
    if (e instanceof ApiError && e.status === 404) await load();
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <section class="card" data-testid="passkeys-card">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon icon="fingerprint" class="h-4 w-4 text-slate-500" />Entrar con huella o cara</h2>
          <InfoTip label="Cómo funciona entrar con huella o cara">
            Atilen usa las llaves de acceso (passkeys) de tu móvil o tu ordenador: al entrar, el dispositivo te pide la huella, la cara o
            su PIN y firma la entrada. Tu huella y tu cara no salen nunca del dispositivo; Atilen solo guarda una clave pública que no
            sirve para nada más. Es opcional: tu contraseña sigue valiendo siempre. Si la llave se sincroniza (iCloud, Google…), sirve
            también en tus otros dispositivos.
          </InfoTip>
        </div>
        <p class="mt-1 max-w-2xl text-sm text-slate-500">Entra sin escribir la contraseña, con la huella, la cara o el PIN de tus dispositivos.</p>
      </div>
      <button v-if="supported && passkeys && !adding && !full" type="button" class="btn-secondary btn-sm" @click="openForm">
        <Icon icon="plus" class="h-3.5 w-3.5" />Añadir este dispositivo
      </button>
    </div>

    <Alert v-if="added" kind="success" class="mt-4">
      «{{ added }}» añadido. La próxima vez, en «Entrar», pulsa «Entrar con huella o cara». Te hemos mandado un aviso por correo.
    </Alert>
    <Alert v-if="error" kind="error" class="mt-4">{{ error }}</Alert>
    <Alert v-if="notice" kind="info" class="mt-4">{{ notice }}</Alert>
    <Alert v-if="!supported" kind="info" class="mt-4">
      Este navegador no permite entrar con huella o cara en esta dirección. Prueba desde la app o con Chrome, Edge, Safari o Firefox
      actualizados.
    </Alert>
    <Alert v-else-if="full && !adding" kind="info" class="mt-4">
      Ya tienes {{ MAX_PASSKEYS }} dispositivos, el máximo: quita alguno para añadir otro.
    </Alert>

    <form v-if="adding" class="mt-4 grid max-w-xl grid-cols-1 gap-4 rounded-lg border border-line bg-surface p-4" novalidate @submit.prevent="add">
      <div>
        <label class="label" for="passkey-password">Tu contraseña</label>
        <input
          id="passkey-password"
          ref="passwordInput"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          :maxlength="PASSWORD_MAX_LENGTH"
          required
          class="input"
        />
        <p v-if="fieldErrors.password" class="field-error">{{ fieldErrors.password[0] }}</p>
        <p v-else class="mt-1 text-xs text-slate-500">Quien tenga este dispositivo entrará sin ella: por eso te la pedimos antes.</p>
      </div>
      <div>
        <label class="label" for="passkey-name">Nombre para reconocerlo</label>
        <input id="passkey-name" v-model="form.name" type="text" :maxlength="NAME_MAX_LENGTH" class="input" placeholder="Mi dispositivo" />
        <p v-if="fieldErrors.name" class="field-error">{{ fieldErrors.name[0] }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button v-busy="saving" type="submit" class="btn-primary" :disabled="saving || !form.password">
          <Icon icon="fingerprint" class="h-4 w-4" />{{ saving ? 'Esperando al dispositivo…' : 'Continuar' }}
        </button>
        <button type="button" class="btn-ghost" :disabled="saving" @click="closeForm">Cancelar</button>
      </div>
    </form>

    <span v-if="!passkeys && !loadError" class="skeleton mt-4 block h-12" role="status" aria-label="Cargando tus dispositivos…" />
    <Alert v-else-if="loadError" kind="error" class="mt-4">
      {{ loadError }}
      <button type="button" class="btn-secondary btn-sm mt-3 flex" @click="load">Reintentar</button>
    </Alert>
    <p v-else-if="passkeys && passkeys.length === 0 && !adding" class="mt-4 text-sm text-slate-500">
      Aún no has añadido ningún dispositivo.
    </p>

    <template v-if="passkeys && passkeys.length > 0">
      <Alert v-if="rowError" kind="error" class="mt-4">{{ rowError }}</Alert>
      <ul class="mt-4 divide-y divide-line rounded-lg border border-line" aria-label="Dispositivos para entrar con huella o cara">
        <li v-for="passkey in passkeys" :key="passkey.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
          <form v-if="editingId === passkey.id" class="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-2" @submit.prevent="rename(passkey)">
            <label class="sr-only" :for="`passkey-${passkey.id}`">Nombre del dispositivo</label>
            <input
              :id="`passkey-${passkey.id}`"
              v-model="editName"
              type="text"
              :maxlength="NAME_MAX_LENGTH"
              class="input min-w-0 flex-1 basis-40"
              placeholder="Mi dispositivo"
              @keydown.esc="editingId = null"
            />
            <button v-busy="busyId === passkey.id" type="submit" class="btn-secondary btn-sm" :disabled="busyId === passkey.id">Guardar</button>
            <button type="button" class="btn-ghost btn-sm" @click="editingId = null">Cancelar</button>
          </form>
          <template v-else>
            <div class="min-w-0 flex-1 basis-48">
              <p class="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                <span class="min-w-0 break-words">{{ passkey.name }}</span>
                <Badge v-if="passkey.synced" tone="blue">Sincronizada</Badge>
              </p>
              <p class="text-xs text-slate-500">Añadido el {{ formatDate(passkey.createdAt) }}</p>
            </div>
            <div class="flex gap-1">
              <button type="button" class="btn-ghost btn-sm" :disabled="busyId !== null" @click="startRename(passkey)">
                <Icon icon="pen" class="h-3.5 w-3.5" />Nombre
              </button>
              <button v-busy="busyId === passkey.id" type="button" class="btn-ghost-danger btn-sm" :disabled="busyId !== null" @click="remove(passkey)">
                <Icon icon="trash" class="h-3.5 w-3.5" />Quitar
              </button>
            </div>
          </template>
        </li>
      </ul>
    </template>
  </section>
</template>
