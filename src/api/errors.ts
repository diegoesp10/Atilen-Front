import type { ProblemDetails } from '@/types/api';
import { UPDATING_CODE } from '@/api/appStatus';

// Los errores de la API y los que da la propia web cuando no llega a tener respuesta (sin conexión, tarda demasiado o
// la sesión ya ha caducado). http.ts reexporta ApiError, isUpdatingError y errorMessage: se siguen importando de allí.

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? problem.title ?? `Error ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }

  /** Errores de validación por campo (claves en camelCase, como las devuelve la API). */
  get fieldErrors(): Record<string, string[]> {
    return this.problem.errors ?? {};
  }

  /** Código del catálogo de errores (p. ej. license.required), si la API lo mandó. */
  get code(): string | null {
    return this.problem.code ?? null;
  }
}

/** El 401 con el que la API rechazaría un token caducado, sin llegar a pedirlo. */
export function sessionExpired(): ApiError {
  return new ApiError(401, {
    status: 401,
    title: 'No autenticado',
    detail: 'Tu sesión ha caducado o ya no es válida: vuelve a iniciar sesión.',
    code: 'auth.session_expired',
  });
}

export function tooSlow(path: string): ApiError {
  return new ApiError(0, { title: 'Sin respuesta', detail: path.startsWith('/media') ? 'El servicio de vídeo está tardando demasiado en responder. Comprueba tu conexión a internet y vuelve a intentarlo en un momento.' : 'Atilen está tardando demasiado en responder. Comprueba tu conexión a internet y vuelve a intentarlo en un momento.' });
}

export function unreachable(path = ''): ApiError {
  return new ApiError(0, { title: 'Sin conexión', detail: path.startsWith('/media') ? 'No hemos podido conectar con el servicio de vídeo. Comprueba tu conexión a internet y vuelve a intentarlo en un momento.' : 'No hemos podido conectar con Atilen. Comprueba tu conexión a internet y vuelve a intentarlo en un momento.' });
}

/** El 503 de «actualizando» (no un fallo del servidor). */
export function isUpdatingError(error: unknown): boolean {
  return error instanceof ApiError && error.code === UPDATING_CODE;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Se ha producido un error inesperado.';
}
