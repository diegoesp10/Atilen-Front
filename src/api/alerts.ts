import { http } from './http';
import type { ClubAlertsDto } from '@/types/api';

/** Avisos de la campanita del club (solo cuentas de club). */
/** Campanita de cualquier cuenta: club (licencia, solicitudes), jugador (convocatorias) y cuerpo técnico (bajas y ausencias). */
export const alertsApi = {
  mine: () => http<ClubAlertsDto>('/api/alerts', { silent: true }),
  read: (alertId: string) => http<ClubAlertsDto>(`/api/alerts/${alertId}/read`, { method: 'POST', silent: true, keepCache: true }),
  readAll: () => http<ClubAlertsDto>('/api/alerts/read', { method: 'POST', silent: true, keepCache: true }),
  seen: (alertIds: string[]) =>
    http<ClubAlertsDto>('/api/alerts/seen', { method: 'POST', body: { alertIds }, silent: true, keepCache: true }),
};
