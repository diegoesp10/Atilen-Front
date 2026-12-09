import { http } from './http';
import type { PresencePulseDto } from '@/types/api';

/**
 * Latido de la sesión (la lista de gente en sesión de la administración): la página en la que está la cuenta, o null
 * (204) si la API ya no acepta la sesión. Con `end` y el token de la sesión que se cierra, desaparece de la lista al momento.
 */
export const presenceApi = {
  ping: (path: string) => http<PresencePulseDto | null>('/api/presence', { method: 'POST', body: { path }, silent: true, keepCache: true }),
  end: (token: string) => http<void>('/api/presence', { method: 'DELETE', token, silent: true, keepCache: true }),
};
