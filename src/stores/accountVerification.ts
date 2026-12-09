import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { api } from '@/api';
import { useAuthStore } from './auth';

/**
 * La verificación de la cuenta (club, cuerpo técnico o jugador): si falta, a qué correo llega el enlace y el envío de otro.
 * Lo comparten el aviso de la campanita y la tarjeta «Verifica tu cuenta» de Configuración y «Mi perfil»: lo que se
 * pide en un sitio se ve en el otro. Lo que se hace al acabar (el aviso flotante) va en useResendVerification.
 */
export const useAccountVerificationStore = defineStore('accountVerification', () => {
  const auth = useAuthStore();

  /** La cuenta aún no está verificada: darse de alta no basta, hay que abrir el enlace del correo. */
  const pending = computed(() => auth.isAuthenticated && !!auth.account && !auth.account.verifiedAt);
  /** El correo de la cuenta, el del alta: ahí llega el enlace. */
  const email = computed(() => auth.email);
  /** A qué correo se mandó en esta sesión el último que se pidió (null si aún no se ha pedido ninguno). */
  const sentTo = ref<string | null>(null);
  const sending = ref(false);

  let inFlight: Promise<string> | null = null;

  /** Pide otro correo con el enlace y devuelve a qué dirección ha salido. Pulsar dos veces no manda dos. */
  function resend(): Promise<string> {
    inFlight ??= (async () => {
      sending.value = true;
      try {
        const { email: to } = await api.auth.resendVerification();
        sentTo.value = to;
        return to;
      } finally {
        sending.value = false;
        inFlight = null;
      }
    })();
    return inFlight;
  }

  // Otra cuenta en este navegador: lo de la anterior no vale.
  watch(() => auth.sessionKey, () => {
    sentTo.value = null;
  });

  return { pending, email, sentTo, sending, resend };
});
