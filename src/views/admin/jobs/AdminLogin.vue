<script setup lang="ts">
import { ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import AdminMfaStep from '@/components/admin/AdminMfaStep.vue';
import Alert from '@/components/ui/Alert.vue';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import type { AdminAuthResponse, AdminMfaChallenge } from '@/types/api';

/**
 * El acceso del administrador: usuario y contraseña y, en publicación, el código de la app de autenticación. Al entrar
 * empieza su sesión (que cierra la de la cuenta que hubiera) y avisa con `started`. `error` es el aviso de arriba, que
 * también pone la página al caducar la sesión; el usuario lo guarda la página para que siga escrito al volver a entrar.
 */
const emit = defineEmits<{ started: [] }>();
const loginError = defineModel<string | null>('error', { required: true });
const userName = defineModel<string>('userName', { required: true });

const admin = useAdminSessionStore();
const auth = useAuthStore();

const password = ref('');
const loggingIn = ref(false);
// En publicación la contraseña no basta: el login devuelve el reto del código de la app de autenticación.
const mfa = ref<{ challenge: AdminMfaChallenge; userName: string } | null>(null);

async function login() {
  loggingIn.value = true;
  loginError.value = null;
  try {
    const response = await adminApi.login(userName.value, password.value);
    password.value = '';
    if (response.mfa) mfa.value = { challenge: response.mfa, userName: response.userName };
    else start(response);
  } catch (e) {
    loginError.value = errorMessage(e);
  } finally {
    loggingIn.value = false;
  }
}

function start(response: AdminAuthResponse) {
  if (!response.accessToken || !response.expiresAt) return;
  mfa.value = null;
  admin.start({ token: response.accessToken, userName: response.userName, expiresAt: response.expiresAt });
  emit('started');
}

function restartLogin(message: string | null) {
  mfa.value = null;
  loginError.value = message;
}
</script>

<template>
  <section class="mx-auto max-w-md" data-page-surface="transparent">
    <div v-if="mfa" class="card">
      <AdminMfaStep :challenge="mfa.challenge" :user-name="mfa.userName" @verified="start" @restart="restartLogin" />
    </div>
    <div v-else class="card">
      <h1 class="flex items-center gap-2 text-2xl font-bold text-slate-900"><Icon icon="lock" class="h-5 w-5 text-accent-400" /> Administración</h1>
      <p class="mt-1 text-sm text-slate-500">Trabajos en segundo plano y llamadas a las webs externas. Solo para el administrador.</p>
      <form class="mt-6 space-y-4" @submit.prevent="login">
        <Alert v-if="loginError" kind="error">{{ loginError }}</Alert>
        <Alert v-if="auth.isAuthenticated" kind="warning">
          Tienes abierta la sesión de <strong>{{ auth.displayName }}</strong>. Al entrar como administrador se cerrará: las dos no pueden convivir.
        </Alert>
        <div>
          <label class="label" for="admin-user">Usuario</label>
          <input id="admin-user" v-model="userName" type="text" autocomplete="username" required class="input" />
        </div>
        <div>
          <label class="label" for="admin-password">Contraseña</label>
          <input id="admin-password" v-model="password" type="password" autocomplete="current-password" required class="input" />
        </div>
        <button type="submit" class="btn-primary w-full py-2.5" v-busy="loggingIn" :disabled="loggingIn">{{ loggingIn ? 'Entrando…' : 'Entrar' }}</button>
      </form>
    </div>
  </section>
</template>
