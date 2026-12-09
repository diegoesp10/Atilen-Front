import type { AppStatusDto } from '@/api/appStatus';
import { UPDATING_PATH } from '@/router/updatingGuard';

/** Cada cuánto vuelve a preguntar la página «Actualizando» si ya ha acabado. */
export const CHECK_EVERY_MS = 15_000;
// La barra nunca llega al final por su cuenta: llegar al tiempo previsto no es haber acabado.
const MAX_PROGRESS = 0.95;

/** Cuándo se calcula que acaba (ms), si se sabe desde cuándo y cuánto tarda. */
export function expectedEnd(status: AppStatusDto): number | null {
  if (!status.since || !status.retryAfterSeconds) return null;
  const since = Date.parse(status.since);
  return Number.isNaN(since) ? null : since + status.retryAfterSeconds * 1000;
}

/** Lo que falta, en «m:ss» (nunca negativo). */
export function countdown(remainingMs: number): string {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Cuánto va de lo previsto (0 a 0,95); null si no se sabe y la barra va sin medida. */
export function progressOf(status: AppStatusDto, now: number): number | null {
  const end = expectedEnd(status);
  if (end === null || !status.since) return null;
  const since = Date.parse(status.since);
  const total = end - since;
  return total > 0 ? Math.min(MAX_PROGRESS, Math.max(0, (now - since) / total)) : null;
}

/** «hace 5 s», «hace 2 min»: cuándo se preguntó por última vez. */
export function agoLabel(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  return seconds < 60 ? `hace ${seconds} s` : `hace ${Math.round(seconds / 60)} min`;
}

/** Al acabar: recarga entera en esa página, no una navegación, porque la versión nueva trae sus propios ficheros. */
export function reloadInto(path: string) {
  window.location.replace(path);
}

/** A dónde volver al acabar: una dirección de la propia web (nunca otra, ni esta misma página) o el inicio. */
export function returnPath(volver: unknown): string {
  if (typeof volver !== 'string' || !volver.startsWith('/') || volver.startsWith('//')) return '/';
  return volver.startsWith(UPDATING_PATH) ? '/' : volver;
}
