<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import Alert from '@/components/ui/Alert.vue';
import EmailText from '@/components/ui/EmailText.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { useResendVerification } from '@/composables/useResendVerification';
import { useAuthStore } from '@/stores/auth';
import { VERIFICATION_HELP } from '@/utils/accountNotices';

/**
 * «Verifica tu cuenta» en la configuración (la del club y del técnico, y «Mi perfil» del jugador) mientras la cuenta no está
 * verificada: a qué correo llega el enlace (el de la cuenta, el del alta) y el botón para mandarlo. Lo que pasa al
 * pedirlo (enviado, o que aún no se puede) lo dice un aviso flotante, como desde la campanita, con la que comparte el
 * estado. El enlace se abre en otra pestaña: al volver a esta se pide la cuenta otra vez y, si ya está verificada, la
 * tarjeta se va sola. Verificada no sale; desde cuándo lo está va en los datos de la cuenta.
 */
const auth = useAuthStore();
const { pending: unverified, email, sentTo, sending, resend } = useResendVerification();

useEventListener(window, 'focus', () => {
  if (unverified.value) auth.refreshAccount().catch(() => undefined);
});
</script>

<template>
  <section v-if="unverified" class="card border-warning-line" data-testid="verify-account-card">
    <div class="flex items-center gap-1">
      <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900">
        <Icon icon="envelope" class="h-4 w-4 text-slate-500" />Verifica tu cuenta
      </h2>
      <InfoTip label="Por qué hay que verificar la cuenta">{{ VERIFICATION_HELP }}</InfoTip>
    </div>

    <Alert v-if="sentTo" kind="success" class="mt-3">
      Te lo hemos mandado a <strong><EmailText :email="sentTo" /></strong>. Abre el enlace del correo para verificar tu
      cuenta; si en unos minutos no lo ves, mira en el correo no deseado.
    </Alert>
    <Alert v-else kind="warning" class="mt-3">
      Tu cuenta aún no está verificada. Abre el enlace del correo que te mandamos al darte de alta o pide otro.
    </Alert>

    <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
      <button v-busy="sending" type="button" class="btn-primary" :disabled="sending" @click="resend">
        <Icon icon="paper-plane" class="h-3.5 w-3.5" />{{ sentTo ? 'Mandarlo otra vez' : 'Mandarme el correo' }}
      </button>
      <p v-if="email" class="min-w-0 text-sm text-slate-600">
        Llega a <strong class="text-slate-900"><EmailText :email="email" /></strong>, el correo de tu cuenta.
      </p>
    </div>
  </section>
</template>
