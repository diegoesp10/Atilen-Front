<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ApiError, errorMessage } from '@/api/http';
import AuthPanel from '@/components/layout/AuthPanel.vue';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { usePasskeySignIn } from '@/composables/usePasskeySignIn';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth';
import { formatSpainDay } from '@/utils/format';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const toast = useToast();
// Permite probar las validaciones del servidor desde el login local sin cambiar el formulario de producción.
const backendTest = computed(() => import.meta.env.DEV && route.query.backendTest === '1');

// «Mantener la sesión iniciada»: marcado, la sesión sigue en este navegador mientras se use al menos una vez al mes;
// sin marcar (un ordenador compartido), se cierra al cerrar el navegador.
// Recién puesta la contraseña nueva con el enlace del correo, o recién pedida la baja, el email ya viene escrito y el aviso
// lo dice.
const passwordReset = auth.passwordReset;
const deletionDueAt = auth.deletionDueAt;
const form = reactive({ email: ((passwordReset || deletionDueAt) && auth.recoveryEmail) || '', password: '', rememberMe: true });
auth.passwordReset = false;
auth.deletionDueAt = null;
auth.recoveryEmail = null;
const loading = ref(false);
const error = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});
/** La cuenta tiene una baja pendiente: el mensaje de la API (con la fecha) y el botón para cancelarla con lo escrito. */
const pendingDeletion = ref<string | null>(null);
const cancelling = ref(false);

function goOn() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
  return router.push(redirect);
}

function reset() {
  error.value = null;
  fieldErrors.value = {};
  pendingDeletion.value = null;
}

function fail(e: unknown) {
  if (e instanceof ApiError && e.code === 'privacy.deletion_pending') pendingDeletion.value = errorMessage(e);
  else error.value = errorMessage(e);
  if (e instanceof ApiError) fieldErrors.value = e.fieldErrors;
}

async function submit() {
  loading.value = true;
  reset();
  try {
    await auth.login(form);
    await goOn();
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}

// Entrar con huella o cara (opcional): el botón y, si el navegador lo admite, sus sugerencias en el campo del email.
const { available: passkeyAvailable, busy: passkeyBusy, signIn: signInWithPasskey } = usePasskeySignIn({
  rememberMe: () => form.rememberMe,
  onSignedIn: goOn,
  onError: (e) => {
    reset();
    fail(e);
  },
});

async function cancelDeletion() {
  cancelling.value = true;
  reset();
  try {
    await auth.cancelDeletion(form);
    toast.success('Tu cuenta sigue como estaba. Si tenías una licencia, su renovación se canceló al pedir la baja: puedes reanudarla en «Mi suscripción».',
      { title: 'Baja cancelada', key: 'account-deletion' });
    await goOn();
  } catch (e) {
    fail(e);
  } finally {
    cancelling.value = false;
  }
}
</script>

<template>
  <AuthPanel title="Todo tu club, del vestuario a la taquilla" subtitle="Para clubes, cuerpos técnicos y jugadores.">
    <h1 class="text-3xl font-bold text-slate-900">Entrar</h1>
    <p class="mt-1 text-sm text-slate-500">Con la cuenta de tu club, de tu cuerpo técnico o de jugador.</p>

    <form class="mt-6 space-y-4" :novalidate="backendTest" @submit.prevent="submit">
      <Alert v-if="backendTest" kind="warning">Prueba del backend: la validación del navegador está desactivada.</Alert>
      <Alert v-if="error" kind="error">{{ error }}</Alert>
      <Alert v-else-if="pendingDeletion" kind="warning">
        {{ pendingDeletion }}
        <button v-busy="cancelling" type="button" class="btn-secondary mt-3 flex" :disabled="cancelling" @click="cancelDeletion">
          <Icon icon="arrow-rotate-left" class="mr-1.5 h-3.5 w-3.5" />{{ cancelling ? 'Cancelando la baja…' : 'Cancelar la baja' }}
        </button>
      </Alert>
      <Alert v-else-if="deletionDueAt" kind="info">
        Baja pedida: tu cuenta se borrará el {{ formatSpainDay(deletionDueAt) }}. Hasta entonces, para cancelarla entra con tu email y tu
        contraseña. Te lo hemos mandado también por correo.
      </Alert>
      <Alert v-else-if="passwordReset" kind="success">Contraseña cambiada y sesiones cerradas en todos los dispositivos. Entra con la nueva.</Alert>
      <Alert v-else-if="auth.expired" kind="info">Tu sesión ha caducado o ya no es válida: vuelve a entrar.</Alert>

      <div>
        <label class="label" for="email">Email</label>
        <!-- «webauthn»: el navegador sugiere aquí también las passkeys de Atilen que tenga (entrar con huella o cara). -->
        <input id="email" v-model="form.email" type="email" autocomplete="username webauthn" required class="input" />
        <p v-if="fieldErrors.email" class="field-error">{{ fieldErrors.email[0] }}</p>
      </div>

      <div>
        <div class="flex flex-wrap items-center justify-between gap-x-3">
          <label class="label" for="password">Contraseña</label>
          <RouterLink
            :to="{ name: 'forgot-password' }"
            class="tap-target mb-1 text-xs font-medium text-accent-400 hover:underline"
            @click="auth.recoveryEmail = form.email.trim() || null"
          >¿Has olvidado tu contraseña?</RouterLink>
        </div>
        <input id="password" v-model="form.password" type="password" autocomplete="current-password" required class="input" />
        <p v-if="fieldErrors.password" class="field-error">{{ fieldErrors.password[0] }}</p>
      </div>

      <div>
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="form.rememberMe" type="checkbox" class="h-4 w-4 accent-brand-500" />
          Mantener la sesión iniciada
        </label>
        <p class="mt-1 text-xs text-slate-500">
          {{ form.rememberMe
            ? 'En este navegador seguirás dentro mientras entres al menos una vez al mes.'
            : 'Tu sesión se cerrará al cerrar el navegador: mejor en un ordenador compartido.' }}
        </p>
      </div>

      <button v-busy="loading" type="submit" class="btn-primary w-full py-2.5" :disabled="loading || passkeyBusy">{{ loading ? 'Entrando…' : 'Entrar' }}</button>
    </form>

    <div v-if="passkeyAvailable" class="mt-4" data-testid="passkey-sign-in">
      <p class="flex items-center gap-3 text-xs text-slate-500" aria-hidden="true">
        <span class="h-px flex-1 bg-line" />o<span class="h-px flex-1 bg-line" />
      </p>
      <div class="mt-4 flex items-center gap-2">
        <button
          v-busy="passkeyBusy"
          type="button"
          class="btn-secondary flex-1 py-2.5"
          :disabled="loading || passkeyBusy"
          @click="signInWithPasskey"
        >
          <Icon icon="fingerprint" class="h-4 w-4" />{{ passkeyBusy ? 'Entrando…' : 'Entrar con huella o cara' }}
        </button>
        <InfoTip label="Qué es entrar con huella o cara">
          Sin escribir la contraseña: con la huella, la cara o el PIN de tu móvil o tu ordenador. Primero añade el dispositivo en
          Configuración, en «Entrar con huella o cara». Tu huella y tu cara no salen nunca del dispositivo: Atilen no las ve ni las
          guarda. Desde un ordenador también puedes usar tu móvil con el código QR que te enseña el navegador.
        </InfoTip>
      </div>
    </div>

    <p class="mt-6 text-center text-sm text-slate-500">
      ¿Aún no tienes cuenta?
      <RouterLink to="/registro" class="font-semibold text-accent-400 hover:underline">Date de alta</RouterLink>
    </p>
  </AuthPanel>
</template>
