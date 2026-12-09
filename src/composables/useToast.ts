import { shallowReactive } from 'vue';

export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export interface ToastOptions {
  /** Primera línea en negrita; sin ella, el mensaje va solo. */
  title?: string;
  /** Milisegundos a la vista antes de irse solo; null para que solo se cierre a mano. Por defecto, según el tipo. */
  durationMs?: number | null;
  /** Lo que identifica al aviso: uno nuevo con la misma clave sustituye al que había. Por defecto, su tipo y su texto. */
  key?: string;
}

export interface Toast {
  id: number;
  key: string;
  kind: ToastKind;
  title: string | null;
  message: string;
  durationMs: number | null;
}

// Lo que dura cada tipo: los de aviso y error se leen con más calma (y suelen decir qué hacer).
export const TOAST_DURATION_MS: Record<ToastKind, number> = { success: 5_000, info: 5_000, warning: 8_000, error: 8_000 };
// Más de estos a la vez taparían la página: el más antiguo deja sitio al nuevo.
export const MAX_TOASTS = 4;

// Una sola pila para toda la app (ToastHost, en AppShell, la pinta); como confirmDialog, se usa desde cualquier sitio.
export const toasts = shallowReactive<Toast[]>([]);
let lastId = 0;

/** Enseña un aviso flotante y devuelve su id. El mismo aviso otra vez no se apila: sustituye al anterior y vuelve a contar. */
export function showToast(kind: ToastKind, message: string, options: ToastOptions = {}): number {
  const key = options.key ?? `${kind}:${options.title ?? ''}:${message}`;
  const repeated = toasts.findIndex((t) => t.key === key);
  if (repeated >= 0) toasts.splice(repeated, 1);
  const toast: Toast = {
    id: ++lastId,
    key,
    kind,
    title: options.title ?? null,
    message,
    durationMs: options.durationMs === undefined ? TOAST_DURATION_MS[kind] : options.durationMs,
  };
  toasts.push(toast);
  if (toasts.length > MAX_TOASTS) toasts.splice(0, toasts.length - MAX_TOASTS);
  return toast.id;
}

export function dismissToast(id: number) {
  const index = toasts.findIndex((t) => t.id === id);
  if (index >= 0) toasts.splice(index, 1);
}

export function clearToasts() {
  toasts.splice(0, toasts.length);
}

export const toast = {
  success: (message: string, options?: ToastOptions) => showToast('success', message, options),
  info: (message: string, options?: ToastOptions) => showToast('info', message, options),
  warning: (message: string, options?: ToastOptions) => showToast('warning', message, options),
  error: (message: string, options?: ToastOptions) => showToast('error', message, options),
  dismiss: dismissToast,
} as const;

/** Los avisos flotantes de confirmación («Correo enviado a…») o de lo que no se ha podido hacer, desde un componente. */
export function useToast() {
  return toast;
}
