import { errorMessage } from '@/api/http';
import { isStandalone } from '@/utils/serviceWorker';

// Lo del navegador para las notificaciones push (stores/push.ts): qué tiene, sus suscripciones, una espera con límite y
// sus fallos dichos en castellano.

export const hasWindow = typeof window !== 'undefined';
export const isIos = hasWindow && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const supported = hasWindow && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Brave trae apagado el servicio de notificaciones: su fallo tiene un arreglo propio.
const isBrave = hasWindow && 'brave' in navigator;

class PushTimeout extends Error {}

/** La promesa, o un PushTimeout si tarda más de `ms`; si llega después, se le pasa a `late` lo que traiga. */
export function withTimeout<T>(promise: Promise<T>, ms: number, message: string, late?: (value: T) => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expired = true;
      reject(new PushTimeout(message));
    }, ms);
  });
  const settled = promise.then((value) => {
    if (expired) late?.(value);
    return value;
  });
  return Promise.race([settled, timeout]).finally(() => clearTimeout(timer));
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export function keysOf(subscription: PushSubscription) {
  const keys = subscription.toJSON().keys ?? {};
  return { p256dh: keys.p256dh ?? '', auth: keys.auth ?? '' };
}

// La suscripción se hizo con la clave pública de ahora (si el servidor la cambia, las anteriores dejan de valer).
export function sameKey(subscription: PushSubscription, publicKey: string): boolean {
  const current = subscription.options?.applicationServerKey;
  if (!current) return true;
  const a = new Uint8Array(current);
  const b = fromBase64Url(publicKey);
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

// Lo que falla en el navegador (permiso, servicio push) viene en inglés: se dice en castellano.
export function pushError(error: unknown): string {
  if (error instanceof PushTimeout) return error.message;
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError')
      return 'El navegador no ha dejado activar las notificaciones. Revisa el permiso de Atilen en la configuración del sitio.';
    return isBrave
      ? 'Brave trae apagado su servicio de notificaciones. Actívalo en su configuración de privacidad («servicios de Google para la mensajería push»), reinicia el navegador y vuelve a intentarlo.'
      : 'El servicio de notificaciones del navegador no ha respondido. Vuelve a intentarlo dentro de un rato; si sigue igual, prueba con otro navegador.';
  }
  return errorMessage(error);
}

// Nombre del dispositivo en la lista de la cuenta: navegador y sistema, nada que identifique a la persona.
export function deviceLabel(): string {
  const ua = navigator.userAgent;
  const browser = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
      : /SamsungBrowser\//.test(ua) ? 'Samsung Internet'
        : /Firefox\/|FxiOS\//.test(ua) ? 'Firefox'
          : /Chrome\/|CriOS\//.test(ua) ? 'Chrome'
            : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const os = /iPhone/.test(ua) ? 'iPhone'
    : /iPad/.test(ua) || isIos ? 'iPad'
      : /Android/.test(ua) ? 'Android'
        : /Windows/.test(ua) ? 'Windows'
          : /Mac OS X|Macintosh/.test(ua) ? 'Mac'
            : /Linux|CrOS/.test(ua) ? 'Linux' : null;
  const name = os ? `${browser} en ${os}` : browser;
  return isStandalone() ? `${name} (app)` : name;
}
