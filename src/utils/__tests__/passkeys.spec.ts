import { afterEach, describe, expect, it, vi } from 'vitest';
import { fromBase64Url, toBase64Url } from '@/utils/base64Url';
import {
  credentialToJson,
  passkeyError,
  passkeysSupported,
  suggestedPasskeyName,
  toCreationOptions,
  toRequestOptions,
} from '@/utils/passkeys';

afterEach(() => {
  vi.unstubAllGlobals();
});

const bytes = (...values: number[]) => new Uint8Array(values).buffer;

describe('passkeys en el navegador', () => {
  it('base64url va y vuelve sin relleno ni + ni /', () => {
    const raw = new Uint8Array([251, 255, 191, 0, 1]);
    const encoded = toBase64Url(raw);
    expect(encoded).toBe('-_-_AAE');
    expect([...fromBase64Url(encoded)]).toEqual([...raw]);
    expect(toBase64Url(new Uint8Array([9, 8, 7, 6]).subarray(1, 3))).toBe(toBase64Url(bytes(8, 7)));
  });

  it('las opciones de la API pasan a binario donde el navegador lo pide', () => {
    const creation = toCreationOptions({
      challenge: 'AQID',
      rp: { id: 'atilen.com', name: 'Atilen' },
      user: { id: 'BAU', name: 'ana@club.test', displayName: 'Ana' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      excludeCredentials: [{ id: 'Bgc', type: 'public-key', transports: ['internal'] }],
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    expect([...new Uint8Array(creation.challenge as ArrayBuffer)]).toEqual([1, 2, 3]);
    expect([...new Uint8Array(creation.user.id as ArrayBuffer)]).toEqual([4, 5]);
    expect([...new Uint8Array(creation.excludeCredentials![0].id as ArrayBuffer)]).toEqual([6, 7]);
    expect(creation.authenticatorSelection).toEqual({ residentKey: 'required', userVerification: 'required' });

    const request = toRequestOptions({ challenge: 'CQ', rpId: 'atilen.com', userVerification: 'required' });
    expect([...new Uint8Array(request.challenge as ArrayBuffer)]).toEqual([9]);
    expect(request).toMatchObject({ rpId: 'atilen.com', userVerification: 'required', allowCredentials: undefined });
  });

  it('la respuesta del dispositivo viaja a la API en el JSON de WebAuthn', () => {
    const created = credentialToJson({
      id: 'AQ',
      rawId: bytes(1),
      type: 'public-key',
      authenticatorAttachment: 'platform',
      response: { clientDataJSON: bytes(2), attestationObject: bytes(3), getTransports: () => ['internal', 'hybrid'] },
    } as unknown as PublicKeyCredential);
    expect(created).toEqual({
      id: 'AQ',
      rawId: 'AQ',
      type: 'public-key',
      authenticatorAttachment: 'platform',
      clientExtensionResults: {},
      response: { clientDataJSON: 'Ag', attestationObject: 'Aw', transports: ['internal', 'hybrid'] },
    });

    const signed = credentialToJson({
      id: 'AQ',
      rawId: bytes(1),
      type: 'public-key',
      authenticatorAttachment: null,
      response: { clientDataJSON: bytes(2), authenticatorData: bytes(4), signature: bytes(5), userHandle: bytes(6) },
    } as unknown as PublicKeyCredential);
    expect(signed.response).toEqual({ clientDataJSON: 'Ag', authenticatorData: 'BA', signature: 'BQ', userHandle: 'Bg' });
    expect(signed.authenticatorAttachment).toBeNull();
  });

  it('solo en una dirección segura y con nombre, nunca en una IP', () => {
    vi.stubGlobal('PublicKeyCredential', function PublicKeyCredential() {});
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('navigator', Object.create(navigator, { credentials: { value: {} } }));
    expect(passkeysSupported({ hostname: 'atilen.com' })).toBe(true);
    expect(passkeysSupported({ hostname: 'localhost' })).toBe(true);
    expect(passkeysSupported({ hostname: '127.0.0.1' })).toBe(false);
    expect(passkeysSupported({ hostname: '[::1]' })).toBe(false);

    vi.stubGlobal('isSecureContext', false);
    expect(passkeysSupported({ hostname: 'atilen.com' })).toBe(false);
  });

  it('cancelar no es un error; lo demás se dice en castellano', () => {
    expect(passkeyError(new DOMException('x', 'NotAllowedError'), 'get')).toBeNull();
    expect(passkeyError(new DOMException('x', 'AbortError'), 'create')).toBeNull();
    expect(passkeyError(new DOMException('x', 'InvalidStateError'), 'create')?.message).toContain('ya está entre los que pueden entrar');
    expect(passkeyError(new DOMException('x', 'SecurityError'), 'get')?.message).toContain('en esta dirección');
    const api = new Error('De la API');
    expect(passkeyError(api, 'get')).toBe(api);
  });

  it.each([
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1', 'iPhone'],
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', 'Móvil Android'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0', 'Ordenador con Windows'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15', 'Mac'],
    ['Algo raro', 'Mi dispositivo'],
  ])('propone un nombre por el sistema, sin nada de la persona', (ua, name) => {
    expect(suggestedPasskeyName(ua)).toBe(name);
  });
});
