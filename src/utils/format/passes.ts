import { formatPrice } from './numbers';
import type { MatchPassRequestStatus, MatchPassStatus } from '@/types/api';

// --- Pases ---

export const passStatusLabels: Record<MatchPassStatus, string> = {
  Pending: 'Sin canjear',
  Redeemed: 'Canjeado',
  Revoked: 'Revocado',
  Expired: 'Caducado',
};

export const passRequestStatusLabels: Record<MatchPassRequestStatus, string> = {
  Pending: 'Pendiente',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
  Cancelled: 'Retirada',
};

/** Qué abre un pase: «Acta interna», «Vídeo» o «Acta interna y vídeo» (+ descarga). */
export const passContents = (sheet: boolean, video: boolean, download = false) =>
  [sheet && video ? 'Acta interna y vídeo' : sheet ? 'Acta interna' : video ? 'Vídeo' : '', download ? 'con descarga' : '']
    .filter(Boolean)
    .join(' ');

/** Precio de un pase: «Gratis» o el importe. */
export const passPrice = (cents: number, currency = 'EUR') => (cents === 0 ? 'Gratis' : formatPrice(cents, currency));
