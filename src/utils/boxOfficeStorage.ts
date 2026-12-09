import type { BoxOfficeOperationInput } from '@/types/attendance';

// Lo que se guarda en el navegador para la taquilla (la política de cookies lo explica sin dar el nombre): qué móvil es
// (para sus cifras y las de las otras puertas), los toques que aún no han llegado al servidor y los que se pueden deshacer.
const DEVICE_KEY = 'tt.box-office.device';
export const queueKey = (scope: string) => `tt.box-office.queue.${scope}`;
export const undoKey = (scope: string) => `tt.box-office.undo.${scope}`;

/** Un toque pendiente: también el «Deshacer» lleva el tipo de entrada, para restarlo de las cifras mientras no llega. */
export type PendingOperation = BoxOfficeOperationInput;

export interface UndoableTap {
  id: string;
  ticketId: string | null;
}

/** Identificador aleatorio de un toque o del móvil; sin `randomUUID` (página sin https en la red de casa), a mano. */
export function newId(): string {
  const crypto = globalThis.crypto;
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// En una ventana privada o con el almacenamiento bloqueado no se guarda nada: la cola vive en memoria mientras la página
// esté abierta.
export function read<T>(key: string, fallback: T): T {
  try {
    const text = localStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown[] | string) {
  try {
    if (Array.isArray(value) && value.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin almacenamiento: se sigue igual.
  }
}

export const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** El identificador de este navegador en las taquillas: el mismo para todas, para sus cifras y las de las otras puertas. */
export function boxOfficeDevice(): string {
  const saved = read<string | null>(DEVICE_KEY, null);
  if (typeof saved === 'string' && GUID.test(saved)) return saved;
  const id = newId();
  write(DEVICE_KEY, id);
  return id;
}

export const pendingOf = (value: unknown): PendingOperation[] =>
  Array.isArray(value)
    ? value.filter((o): o is PendingOperation =>
        !!o && typeof o === 'object' && GUID.test((o as PendingOperation).id) && ['Enter', 'Undo'].includes((o as PendingOperation).kind))
    : [];
