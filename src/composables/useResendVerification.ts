import { storeToRefs } from 'pinia';
import { ApiError, errorMessage } from '@/api/http';
import { useToast } from '@/composables/useToast';
import { useAccountVerificationStore } from '@/stores/accountVerification';
import { useAuthStore } from '@/stores/auth';

// Todo lo de este envío va con la misma clave: el resultado nuevo sustituye al anterior en vez de apilarse.
const TOAST_KEY = 'account-verification';

/**
 * «Mandarlo otra vez»: pide otro correo para verificar la cuenta y lo confirma con un aviso flotante («Correo enviado a…»).
 * Si aún no se puede (uno cada 2 minutos y 5 al día), lo dice en un aviso, igual que cualquier otro fallo. Si la cuenta ya
 * estaba verificada (abrió el enlace en otro dispositivo), se pide la cuenta otra vez y el aviso de verificar se va.
 */
export function useResendVerification() {
  const verification = useAccountVerificationStore();
  const auth = useAuthStore();
  const toast = useToast();
  const { sending, sentTo, email, pending } = storeToRefs(verification);

  async function resend() {
    try {
      const to = await verification.resend();
      toast.success('Abre el enlace del correo para verificar tu cuenta.', { title: `Correo enviado a ${to}`, key: TOAST_KEY });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : null;
      if (code === 'auth.verification_too_soon') {
        toast.warning(errorMessage(error), { key: TOAST_KEY });
      } else if (code === 'auth.already_verified') {
        toast.info(errorMessage(error), { key: TOAST_KEY });
        void auth.refreshAccount().catch(() => undefined);
      } else {
        toast.error(errorMessage(error), { title: 'No se ha podido mandar el correo', key: TOAST_KEY });
      }
    }
  }

  return { pending, email, sentTo, sending, resend };
}
