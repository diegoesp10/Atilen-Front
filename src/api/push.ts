import { http } from './http';
import type {
  AlertKind,
  PushConfigDto,
  PushDeviceCheckDto,
  PushDeviceRequest,
  PushRenewRequest,
  PushSettingsDto,
  PushSubscriptionRequest,
  PushTestDto,
} from '@/types/api';

/**
 * Notificaciones push de los avisos: la suscripción de cada navegador y los tipos de aviso que la cuenta quiere recibir
 * así. Desactivarlas y renovar la suscripción van sin sesión: basta con la suscripción y su secreto.
 */
export const pushApi = {
  config: () => http<PushConfigDto>('/api/push/config', { silent: true, anonymous: true }),
  settings: () => http<PushSettingsDto>('/api/push', { silent: true }),
  subscribe: (body: PushSubscriptionRequest) => http<PushSettingsDto>('/api/push/devices', { method: 'POST', body }),
  check: (body: PushDeviceRequest) => http<PushDeviceCheckDto>('/api/push/devices/check', { method: 'POST', body, silent: true }),
  removeDevice: (deviceId: string) => http<PushSettingsDto>(`/api/push/devices/${deviceId}`, { method: 'DELETE' }),
  unsubscribe: (body: PushDeviceRequest) => http<null>('/api/push/unsubscribe', { method: 'POST', body, silent: true, anonymous: true }),
  renew: (body: PushRenewRequest) => http<null>('/api/push/renew', { method: 'POST', body, silent: true, anonymous: true }),
  setKind: (kind: AlertKind, enabled: boolean) => http<PushSettingsDto>('/api/push/kinds', { method: 'PUT', body: { kind, enabled } }),
  test: (endpoint: string) => http<PushTestDto>('/api/push/test', { method: 'POST', body: { endpoint } }),
};
