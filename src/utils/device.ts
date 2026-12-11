// Qué navegador y qué sistema es este dispositivo, para nombrarlo en las listas de la cuenta (notificaciones, huella o
// cara): nada que identifique a la persona.

export const hasWindow = typeof window !== 'undefined';
export const isIos = hasWindow && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export type DeviceOs = 'iPhone' | 'iPad' | 'Android' | 'Windows' | 'Mac' | 'Linux';

export function browserName(ua = navigator.userAgent): string {
  return /Edg(e|A|iOS)?\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
      : /SamsungBrowser\//.test(ua) ? 'Samsung Internet'
        : /Firefox\/|FxiOS\//.test(ua) ? 'Firefox'
          : /Chrome\/|CriOS\//.test(ua) ? 'Chrome'
            : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
}

/** El iPad con iPadOS se presenta como un Mac: se reconoce por la pantalla táctil (isIos). */
export function osName(ua = navigator.userAgent, ios = isIos): DeviceOs | null {
  return /iPhone/.test(ua) ? 'iPhone'
    : /iPad/.test(ua) || ios ? 'iPad'
      : /Android/.test(ua) ? 'Android'
        : /Windows/.test(ua) ? 'Windows'
          : /Mac OS X|Macintosh/.test(ua) ? 'Mac'
            : /Linux|CrOS/.test(ua) ? 'Linux' : null;
}
