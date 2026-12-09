// Lo que se sabe de un token de acceso de la API sin preguntarle: cuándo caduca, su sesión y el email de la cuenta.

export interface TokenClaims {
  iat?: number;
  exp?: number;
  sid?: string;
  email?: string;
}

/**
 * Lo que dice un token según su contenido: cuándo se emitió y cuándo caduca (segundos), su sesión (la misma en todas sus
 * renovaciones) y el email de la cuenta. Es el nuestro, no hace falta la firma.
 */
export function tokenClaims(token: string): TokenClaims {
  try {
    const base64 = (token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as TokenClaims;
  } catch {
    return {};
  }
}

/**
 * Hasta cuándo vale un token recién recibido, con el reloj de este dispositivo: su duración (exp − iat) a partir de
 * ahora, así da igual que el reloj vaya adelantado o atrasado respecto al del servidor. Si no se sabe, no caduca aquí:
 * ya lo dirá la API.
 */
export function untilOf(token: string, expiresAt: string): number {
  const { iat, exp } = tokenClaims(token);
  if (iat && exp) return Date.now() + (exp - iat) * 1000;
  const until = exp ? exp * 1000 : Date.parse(expiresAt);
  return Number.isFinite(until) ? until : Number.POSITIVE_INFINITY;
}
