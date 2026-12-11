import { onBeforeUnmount, onMounted, ref } from 'vue';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { autofillAvailable, getPasskey, passkeyError, passkeysSupported } from '@/utils/passkeys';

// Tras elegir una passkey que la API no acepta (reto caducado, una que ya no vale) se vuelve a ofrecer, con otro reto; no
// más veces que estas por visita, y nunca tras otro fallo (sin conexión, demasiados intentos): no hay bucles contra la API.
const RETRY_CODES: ReadonlySet<string> = new Set(['auth.passkey_expired', 'auth.passkey_invalid']);
const MAX_OFFERS = 5;

/**
 * «Entrar» con huella o cara, de dos maneras: al tocar el campo del email el navegador sugiere las passkeys de Atilen que
 * tenga (autocompletado, si lo admite) y el botón «Entrar con huella o cara» abre su ventana. Solo puede haber una
 * petición al navegador a la vez: el botón cancela la del autocompletado y, al acabar sin entrar, se vuelve a ofrecer.
 * Cada intento pide su reto a la API.
 */
export function usePasskeySignIn(options: {
  /** «Mantener la sesión iniciada», tal como esté al terminar de elegir. */
  rememberMe: () => boolean;
  onSignedIn: () => unknown;
  onError: (error: Error) => void;
}) {
  const auth = useAuthStore();
  const available = passkeysSupported();
  const busy = ref(false);
  let autofill: AbortController | null = null;
  let offers = 0;
  let disposed = false;

  /**
   * Reto, firma del dispositivo y sesión; false si se canceló desde la página antes de pedir la firma. `picked` avisa en
   * cuanto la persona ha elegido una passkey (desde ahí, lo que falle se le dice).
   */
  async function attempt(mode: { autofill: boolean; signal?: AbortSignal }, picked?: () => void) {
    const { challengeId, options: request } = await api.passkeys.signInOptions();
    if (mode.signal?.aborted) return false;
    const credential = await getPasskey(request, mode);
    picked?.();
    busy.value = true;
    await auth.loginWithPasskey({ challengeId, credential, rememberMe: options.rememberMe() });
    return true;
  }

  function report(e: unknown) {
    const error = passkeyError(e, 'get');
    if (error) options.onError(error);
  }

  async function offerAutofill() {
    if (disposed || !available || offers >= MAX_OFFERS || !(await autofillAvailable()) || disposed) return;
    offers++;
    autofill?.abort();
    const controller = new AbortController();
    autofill = controller;
    let picked = false;
    try {
      if (await attempt({ autofill: true, signal: controller.signal }, () => { picked = true; })) await options.onSignedIn();
    } catch (e) {
      // Antes de elegir nada (sin reto, el navegador no lo admite) no hay nada que decir: es una ayuda, no un paso.
      if (controller.signal.aborted || disposed || !picked) return;
      report(e);
      if (e instanceof ApiError && RETRY_CODES.has(e.code ?? '')) void offerAutofill();
    } finally {
      if (autofill === controller) busy.value = false;
    }
  }

  /** El botón: la ventana del navegador para elegir passkey (de este dispositivo, del móvil con el QR o una llave). */
  async function signIn() {
    if (!available || busy.value) return;
    autofill?.abort();
    autofill = null;
    busy.value = true;
    try {
      if (await attempt({ autofill: false })) await options.onSignedIn();
    } catch (e) {
      report(e);
      offers = 0;
      void offerAutofill();
    } finally {
      busy.value = false;
    }
  }

  onMounted(() => void offerAutofill());
  onBeforeUnmount(() => {
    disposed = true;
    autofill?.abort();
  });

  return { available, busy, signIn };
}
