/**
 * El estado de la web mientras se publica una versión nueva. Los scripts de despliegue lo encienden en el contenedor de
 * la web (`atilen-status updating <minutos>`) justo antes de cambiar los contenedores y lo apagan al acabar; mientras
 * tanto, Nginx responde a /api y /media con un 503 marcado (cabecera X-Atilen-Status: updating) y publica el detalle en
 * /app-status.json. No es un fallo: la página «Actualizando» lo cuenta y vuelve sola cuando acaba.
 */
export interface AppStatusDto {
  status: 'live' | 'updating';
  /** Desde cuándo se está actualizando (ISO), si se sabe. */
  since: string | null;
  /** Lo que se calcula que tarda, en segundos, si se sabe. */
  retryAfterSeconds: number | null;
}

export const LIVE: AppStatusDto = { status: 'live', since: null, retryAfterSeconds: null };
export const UPDATING_CODE = 'app.updating';
const UPDATING_HEADER = 'X-Atilen-Status';
const STATUS_PATH = '/app-status.json';

/** Una respuesta de la web mientras se publica una versión nueva (no una caída de la API). */
export function isUpdatingResponse(response: Response): boolean {
  return response.status === 503 && response.headers.get(UPDATING_HEADER) === 'updating';
}

/**
 * Pregunta a la web (su mismo origen, no la API) si se está actualizando. null: no se ha podido saber (sin conexión o
 * con el contenedor de la web a medio cambiar), y quien pregunta sigue como estaba.
 */
export async function fetchAppStatus(): Promise<AppStatusDto | null> {
  let response: Response;
  try {
    response = await fetch(STATUS_PATH, { cache: 'no-store', headers: { Accept: 'application/json' } });
  } catch {
    return null;
  }
  // Un servidor sin este fichero (el de desarrollo devuelve la página de la app): está en marcha.
  if (response.status === 404 || (response.ok && !response.headers.get('content-type')?.includes('json'))) return LIVE;
  if (!response.ok) return null;
  try {
    const data = (await response.json()) as Partial<AppStatusDto>;
    if (data.status !== 'updating') return LIVE;
    return {
      status: 'updating',
      since: typeof data.since === 'string' ? data.since : null,
      retryAfterSeconds: typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0 ? data.retryAfterSeconds : null,
    };
  } catch {
    return null;
  }
}
