import { http } from './http';
import type { PasskeyDto, PasskeyOptionsDto, PasskeyRegistrationRequest, PasskeySignInRequest, AuthResponse } from '@/types/api';
import type { PasskeyCreationOptionsJson, PasskeyRequestOptionsJson } from '@/utils/passkeys';

/**
 * Entrar con huella, cara o el PIN del dispositivo (passkeys). Opcional: la contraseña sigue valiendo siempre. Cada paso
 * con el navegador lleva su reto (de un solo uso y 5 minutos); entrar va sin sesión.
 */
export const passkeysApi = {
  /** Reto para entrar: sin cuenta, el navegador ofrece las passkeys de Atilen que tenga. */
  signInOptions: () =>
    http<PasskeyOptionsDto<PasskeyRequestOptionsJson>>('/api/auth/passkeys/sign-in/options', { method: 'POST', anonymous: true, silent: true }),
  signIn: (body: PasskeySignInRequest) => http<AuthResponse>('/api/auth/passkeys/sign-in', { method: 'POST', body, anonymous: true }),
  list: () => http<PasskeyDto[]>('/api/auth/passkeys', { silent: true }),
  /** Reto para dar de alta este dispositivo: con la contraseña de la cuenta. */
  registrationOptions: (password: string) =>
    http<PasskeyOptionsDto<PasskeyCreationOptionsJson>>('/api/auth/passkeys/registration/options', { method: 'POST', body: { password } }),
  register: (body: PasskeyRegistrationRequest) => http<PasskeyDto>('/api/auth/passkeys', { method: 'POST', body }),
  rename: (id: string, name: string | null) =>
    http<PasskeyDto>(`/api/auth/passkeys/${encodeURIComponent(id)}/name`, { method: 'PUT', body: { name } }),
  remove: (id: string) => http<null>(`/api/auth/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
