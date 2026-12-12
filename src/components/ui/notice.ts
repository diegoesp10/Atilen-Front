/** De qué avisa: lo que ha ido bien, lo que conviene saber, lo que hay que mirar, lo que ha fallado o nada en especial. */
export type NoticeKind = 'success' | 'info' | 'warning' | 'error' | 'neutral';

// El rótulo de cada aviso (Alert, NoticeBar y ToastItem): su palabra, su icono y su color macizo. `bar` es la raya del
// tiempo que le queda a un aviso flotante.
export const noticeLooks: Record<NoticeKind, { label: string; icon: string; tag: string; bar: string }> = {
  success: { label: 'Hecho', icon: 'circle-check', tag: 'bg-success-solid text-white', bar: 'bg-success' },
  info: { label: 'Información', icon: 'circle-info', tag: 'bg-info-solid text-white', bar: 'bg-info' },
  warning: { label: 'Aviso', icon: 'triangle-exclamation', tag: 'bg-warning-solid text-on-warning', bar: 'bg-warning-solid' },
  error: { label: 'Error', icon: 'circle-xmark', tag: 'bg-danger-solid text-white', bar: 'bg-danger' },
  neutral: { label: 'Nota', icon: 'circle-info', tag: 'bg-neutral-solid text-white', bar: 'bg-slate-400' },
};
