import type { RouteLocationRaw } from 'vue-router';
import type { AlertDto, AlertKind } from '@/types/api';

/** El icono y la etiqueta de cada tipo de aviso del servidor: de qué es (partido o entrenamiento no se mezclan). */
export const ALERT_KINDS: Record<AlertKind, { icon: string; label: string }> = {
  LicenseExpiring: { icon: 'credit-card', label: 'Licencia' },
  PassRequest: { icon: 'ticket', label: 'Solicitud de acceso' },
  MatchCallUp: { icon: 'futbol', label: 'Convocatoria · partido' },
  MatchNotCalledUp: { icon: 'futbol', label: 'Convocatoria · partido' },
  TrainingCall: { icon: 'calendar-check', label: 'Entrenamiento · citación' },
  TrainingAbsence: { icon: 'calendar-check', label: 'Entrenamiento · ausencia' },
  CallUpShort: { icon: 'user-group', label: 'Convocatoria · incompleta' },
  CallUpDue: { icon: 'triangle-exclamation', label: 'Convocatoria · sin enviar' },
  LeagueSuspension: { icon: 'ban', label: 'Sanción · comité de competición' },
  InjuryProposal: { icon: 'user-injured', label: 'Lesión · crónica del partido' },
  PassRequestAnswered: { icon: 'ticket', label: 'Solicitud de acceso · respuesta' },
  PassReceived: { icon: 'paper-plane', label: 'Pase · te lo han mandado' },
  VideoStorageLow: { icon: 'hard-drive', label: 'Espacio de vídeo' },
  MatchReschedule: { icon: 'clock-rotate-left', label: 'Cambio de horario' },
  HighlightReceived: { icon: 'film', label: 'Jugada · te la han mandado' },
  HighlightCoverEnded: { icon: 'film', label: 'Jugadas · pasan a tu cuenta' },
  OfficialSheetArrived: { icon: 'file-import', label: 'Acta oficial · ha llegado' },
};

const UNKNOWN_KIND = { icon: 'bell', label: 'Aviso' };

/** Un tipo que este frontal aún no conoce (el servidor va por delante) sale como «Aviso», nunca en blanco. */
export const alertKind = (kind: AlertKind) => ALERT_KINDS[kind] ?? UNKNOWN_KIND;

/** Días que quedan hasta el día al que se refiere el aviso (hoy cuenta como 0); null si no se refiere a ninguno. */
export function alertDaysLeft(alert: Pick<AlertDto, 'dueOn'>, now = new Date()) {
  if (!alert.dueOn) return null;
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((Date.parse(`${alert.dueOn}T00:00:00Z`) - today) / 86_400_000);
}

export const remainingLabel = (days: number) => (days <= 0 ? 'Acaba hoy' : days === 1 ? 'Acaba mañana' : `Quedan ${days} días`);

/**
 * En la página de avisos, `?ver=` señala uno: el de la cuenta por su clave, el del servidor por su id. No es `?aviso=`:
 * ese es el de las notificaciones push (pwa.ts), que marca el aviso como leído y se quita de la dirección.
 */
export const ALERT_FOCUS_QUERY = 'ver';

export const alertsPageFor = (key: string): RouteLocationRaw => ({ name: 'alerts', query: { [ALERT_FOCUS_QUERY]: key } });

/** A dónde lleva pulsar un aviso del servidor: a la página de lo que avisa o, si no tiene, a él mismo en «Avisos». */
export const alertTarget = (alert: Pick<AlertDto, 'id' | 'link'>): RouteLocationRaw => alert.link ?? alertsPageFor(alert.id);
