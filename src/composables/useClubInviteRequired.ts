import { onMounted, ref } from 'vue';
import { api } from '@/api';

/**
 * Si el alta de un club exige invitación (beta cerrada): entonces lo que invita a un club a darse de alta lleva a pedir
 * el piloto (/piloto). Mientras no se sabe, o si no responde, se da por cerrada, que es lo configurado por defecto.
 */
export function useClubInviteRequired() {
  const required = ref(true);
  onMounted(async () => {
    try {
      required.value = (await api.auth.registrationOptions()).clubInviteRequired;
    } catch {
      /* se queda en beta cerrada */
    }
  });
  return required;
}
