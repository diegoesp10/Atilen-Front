import { describe, expect, it, vi } from 'vitest';
import { ApiError, errorMessage, http } from '@/api/http';
import { jsonResponse } from '@/test/factories';
import { setupHttpTests, stubFetch } from './support';

setupHttpTests();

describe('http: errores', () => {
  it('convierte el ProblemDetails de la API en un ApiError con su código y los errores por campo', async () => {
    stubFetch(() =>
      jsonResponse({ status: 400, title: 'Datos no válidos', detail: 'Revisa el dorsal.', code: 'squad.invalid_number', errors: { shirtNumber: ['Ya lo lleva otro'] } }, 400),
    );

    const error = await http('/api/squads/s1/players', { method: 'POST', body: {} }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(400);
    expect(apiError.message).toBe('Revisa el dorsal.');
    expect(apiError.code).toBe('squad.invalid_number');
    expect(apiError.fieldErrors).toEqual({ shirtNumber: ['Ya lo lleva otro'] });
  });

  it('sin cuerpo, el error lleva el estado y su texto', async () => {
    stubFetch(() => jsonResponse(null, 403, 'Forbidden'));

    const error = (await http('/api/clubs/me').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(403);
    expect(error.message).toBe('Forbidden');
    expect(error.code).toBeNull();
    expect(error.fieldErrors).toEqual({});
  });

  it('sin conexión da un ApiError 0 que lo explica (distinto para el vídeo)', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

    const apiError = (await http('/api/seasons').catch((e: unknown) => e)) as ApiError;
    const mediaError = (await http('/media/videos/v1/ticket', { method: 'POST' }).catch((e: unknown) => e)) as ApiError;

    expect(apiError.status).toBe(0);
    expect(apiError.message).toMatch(/No hemos podido conectar con Atilen/);
    expect(mediaError.message).toMatch(/servicio de vídeo/);
  });

  it('una respuesta que no es JSON se da por un 502', async () => {
    stubFetch(() => new Response('<html>proxy</html>', { status: 200 }));

    const error = (await http('/api/seasons').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(502);
    expect(error.problem.title).toBe('Respuesta inesperada');
  });

  it('errorMessage da el texto de cualquier error', () => {
    expect(errorMessage(new ApiError(409, { detail: 'Ya existe.' }))).toBe('Ya existe.');
    expect(errorMessage(new Error('Fallo'))).toBe('Fallo');
    expect(errorMessage('raro')).toBe('Se ha producido un error inesperado.');
  });
});
