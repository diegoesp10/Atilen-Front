import { describe, expect, it } from 'vitest';
import { LIVE } from '@/api/appStatus';
import { agoLabel, countdown, expectedEnd, progressOf, returnPath } from '@/components/status/updating';

const since = '2026-12-09T10:00:00Z';
const start = Date.parse(since);
const updating = { status: 'updating', since, retryAfterSeconds: 300 } as const;

describe('página «Actualizando»: cálculos', () => {
  it('cuándo se calcula que acaba, solo si se sabe desde cuándo y cuánto tarda', () => {
    expect(expectedEnd(updating)).toBe(start + 300_000);
    expect(expectedEnd({ ...updating, since: null })).toBeNull();
    expect(expectedEnd({ ...updating, retryAfterSeconds: null })).toBeNull();
    expect(expectedEnd({ ...updating, since: 'ayer' })).toBeNull();
    expect(expectedEnd(LIVE)).toBeNull();
  });

  it('la cuenta atrás en m:ss, redondeando hacia arriba y nunca negativa', () => {
    expect(countdown(161_000)).toBe('2:41');
    expect(countdown(59_001)).toBe('1:00');
    expect(countdown(5_000)).toBe('0:05');
    expect(countdown(-3_000)).toBe('0:00');
  });

  it('la barra avanza con el tiempo previsto y se para antes del final: llegar al tiempo no es haber acabado', () => {
    expect(progressOf(updating, start)).toBe(0);
    expect(progressOf(updating, start + 150_000)).toBeCloseTo(0.5);
    expect(progressOf(updating, start + 900_000)).toBe(0.95);
    expect(progressOf({ ...updating, retryAfterSeconds: null }, start)).toBeNull();
  });

  it('cuándo se comprobó, en segundos y luego en minutos', () => {
    expect(agoLabel(start, start + 4_200)).toBe('hace 4 s');
    expect(agoLabel(start, start + 125_000)).toBe('hace 2 min');
  });

  it('vuelve solo a direcciones de la propia web y nunca a esta misma página', () => {
    expect(returnPath('/plantillas/s1?tab=partidos')).toBe('/plantillas/s1?tab=partidos');
    expect(returnPath(undefined)).toBe('/');
    expect(returnPath('https://otra.web')).toBe('/');
    expect(returnPath('//otra.web/x')).toBe('/');
    expect(returnPath('/actualizando?volver=/x')).toBe('/');
  });
});
