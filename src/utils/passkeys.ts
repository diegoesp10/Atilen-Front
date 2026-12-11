import { fromBase64Url, toBase64Url } from '@/utils/base64Url';
import { hasWindow, osName } from '@/utils/device';

// Entrar con huella, cara o el PIN del dispositivo (passkeys de WebAuthn): lo que hace el navegador. La API manda las
// opciones en JSON (lo binario en base64url) y espera la respuesta igual; aquí se pasa de una forma a otra a mano, sin
// PublicKeyCredential.parse…FromJSON ni toJSON(), que Safari de iOS 16 y 17 aún no tiene. La huella y la cara nunca salen
// del dispositivo: lo que viaja es una firma.

export type PasskeyCreationOptionsJson = PublicKeyCredentialCreationOptionsJSON;
export type PasskeyRequestOptionsJson = PublicKeyCredentialRequestOptionsJSON;

/** Lo que devuelve el navegador, en el JSON de WebAuthn (PublicKeyCredentialJSON). */
export interface PasskeyCredentialJson {
  id: string;
  rawId: string;
  type: string;
  authenticatorAttachment: string | null;
  clientExtensionResults: Record<string, never>;
  response: Record<string, string | string[] | null>;
}

// En una IP los navegadores no dejan usar passkeys (su dominio ha de ser un nombre).
const IP_HOST = /^(\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:.]+\])$/i;

/**
 * ¿Se puede entrar con huella o cara aquí? Con WebAuthn, en una dirección segura (https o localhost) y con nombre. Sin
 * huella ni cara en el propio dispositivo se puede igual, con el móvil (código QR) o una llave de seguridad.
 */
export function passkeysSupported(location: Pick<Location, 'hostname'> | null = hasWindow ? window.location : null): boolean {
  return !!location
    && hasWindow
    && window.isSecureContext
    && typeof window.PublicKeyCredential === 'function'
    && !!navigator.credentials
    && !IP_HOST.test(location.hostname);
}

/** ¿Ofrece el navegador las passkeys al tocar el campo del email (mediación condicional)? */
export async function autofillAvailable(): Promise<boolean> {
  if (!passkeysSupported()) return false;
  try {
    return (await PublicKeyCredential.isConditionalMediationAvailable?.()) === true;
  } catch {
    return false;
  }
}

export function toCreationOptions(json: PasskeyCreationOptionsJson): PublicKeyCredentialCreationOptions {
  return {
    ...json,
    challenge: fromBase64Url(json.challenge),
    user: { ...json.user, id: fromBase64Url(json.user.id) },
    excludeCredentials: json.excludeCredentials?.map(toDescriptor),
    // Sin extensiones: la API no pide ninguna y el JSON no es lo que espera el navegador.
    extensions: undefined,
  } as PublicKeyCredentialCreationOptions;
}

export function toRequestOptions(json: PasskeyRequestOptionsJson): PublicKeyCredentialRequestOptions {
  return {
    ...json,
    challenge: fromBase64Url(json.challenge),
    allowCredentials: json.allowCredentials?.map(toDescriptor),
    extensions: undefined,
  } as PublicKeyCredentialRequestOptions;
}

const toDescriptor = (d: PublicKeyCredentialDescriptorJSON): PublicKeyCredentialDescriptor =>
  ({ ...d, id: fromBase64Url(d.id) }) as PublicKeyCredentialDescriptor;

export function credentialToJson(credential: PublicKeyCredential): PasskeyCredentialJson {
  const response = credential.response;
  const body: PasskeyCredentialJson['response'] = { clientDataJSON: toBase64Url(response.clientDataJSON) };
  if ('attestationObject' in response) {
    const attestation = response as AuthenticatorAttestationResponse;
    body.attestationObject = toBase64Url(attestation.attestationObject);
    body.transports = attestation.getTransports?.() ?? [];
  } else {
    const assertion = response as AuthenticatorAssertionResponse;
    body.authenticatorData = toBase64Url(assertion.authenticatorData);
    body.signature = toBase64Url(assertion.signature);
    body.userHandle = assertion.userHandle ? toBase64Url(assertion.userHandle) : null;
  }
  return {
    id: credential.id,
    rawId: toBase64Url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment ?? null,
    clientExtensionResults: {},
    response: body,
  };
}

/** Da de alta una passkey en este dispositivo (o en el móvil, con el código QR): el navegador pide la huella, la cara o el PIN. */
export async function createPasskey(options: PasskeyCreationOptionsJson): Promise<PasskeyCredentialJson> {
  const credential = await navigator.credentials.create({ publicKey: toCreationOptions(options) });
  if (!(credential instanceof PublicKeyCredential)) throw new DOMException('Sin credencial', 'NotAllowedError');
  return credentialToJson(credential);
}

/**
 * Firma el reto con una passkey de esta web. Con `autofill`, espera a que se elija una en las sugerencias del campo del
 * email; sin él, el navegador abre su ventana. `signal` la cancela (solo puede haber una petición a la vez).
 */
export async function getPasskey(
  options: PasskeyRequestOptionsJson,
  { autofill = false, signal }: { autofill?: boolean; signal?: AbortSignal } = {},
): Promise<PasskeyCredentialJson> {
  const credential = await navigator.credentials.get({
    publicKey: toRequestOptions(options),
    ...(autofill ? { mediation: 'conditional' as CredentialMediationRequirement } : {}),
    signal,
  });
  if (!(credential instanceof PublicKeyCredential)) throw new DOMException('Sin credencial', 'NotAllowedError');
  return credentialToJson(credential);
}

/**
 * Lo que falla en el navegador, dicho en castellano; null si no hay nada que decir: la persona ha cancelado (o se ha
 * acabado el tiempo, o no tenía ninguna passkey de Atilen) o se ha cancelado desde la página.
 */
export function passkeyError(error: unknown, step: 'create' | 'get'): Error | null {
  if (!(error instanceof DOMException)) return error instanceof Error ? error : new Error('Se ha producido un error inesperado.');
  switch (error.name) {
    case 'NotAllowedError':
    case 'AbortError':
      return null;
    case 'InvalidStateError':
      return new Error(step === 'create'
        ? 'Este dispositivo ya está entre los que pueden entrar en tu cuenta con huella o cara.'
        : 'No hemos podido usar la huella o la cara de este dispositivo. Vuelve a intentarlo.');
    case 'SecurityError':
      return new Error('Este navegador no deja usar la huella o la cara en esta dirección de Atilen.');
    case 'NotSupportedError':
      return new Error('Este dispositivo no tiene huella, cara ni PIN que se puedan usar aquí. Prueba con tu móvil.');
    default:
      return new Error('No hemos podido usar la huella o la cara de este dispositivo. Vuelve a intentarlo.');
  }
}

/** El nombre que se propone al dar de alta este dispositivo: su sistema, nada que identifique a la persona. */
export function suggestedPasskeyName(ua?: string): string {
  switch (osName(ua)) {
    case 'iPhone': return 'iPhone';
    case 'iPad': return 'iPad';
    case 'Android': return 'Móvil Android';
    case 'Mac': return 'Mac';
    case 'Windows': return 'Ordenador con Windows';
    case 'Linux': return 'Ordenador con Linux';
    default: return 'Mi dispositivo';
  }
}
