import { formatDecimal, formatNumber } from './numbers';
import type { VideoAccessLevel, VideoPart, VideoStatus } from '@/types/api';

// --- Vídeos: acceso, partes, estado, duración y espacio ---

export const videoAccessLabels: Record<VideoAccessLevel, string> = {
  None: 'Sin acceso',
  Locked: 'Privado',
  Owner: 'Tu plantilla',
  Pass: 'Con tu pase',
  Admin: 'Administración',
};

export const videoPartLabels: Record<VideoPart, string> = {
  Full: 'Partido completo',
  FirstHalf: '1ª parte',
  SecondHalf: '2ª parte',
};

export const videoStatusLabels: Record<VideoStatus, string> = {
  Uploaded: 'En cola para comprimir',
  Processing: 'Comprimiendo',
  Ready: 'Listo',
  Failed: 'Sin comprimir',
};

// Lo que dura un vídeo: «96 min», o en segundos si no llega al minuto («25 s», no «0 min»).
export const formatMinutes = (seconds: number) => (seconds < 59.5 ? `${Math.max(1, Math.round(seconds))} s` : `${Math.round(seconds / 60)} min`);

/** Contador de un vídeo (personas distintas que lo han visto): «Sin visualizaciones», «1 visualización», «12 visualizaciones». */
export const formatViews = (views: number) =>
  views === 0 ? 'Sin visualizaciones' : views === 1 ? '1 visualización' : `${formatNumber(views, 0)} visualizaciones`;

/** Momento del vídeo como lo escribe el analizador: «03:26» y, pasada la hora, «1:01:35». */
export function formatVideoClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const rest = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${minutes}:${rest}` : `${minutes}:${rest}`;
}

export const formatBytes = (bytes: number) =>
  bytes >= 1024 ** 3 ? `${formatDecimal(bytes / 1024 ** 3, 2)} GB` : bytes >= 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(0)} MB` : `${Math.ceil(bytes / 1024)} KB`;

/**
 * Espacio de vídeo como lo cuenta la licencia (y lo factura el almacén): GB de 1000 MB, igual que los mensajes
 * de la API. «2,5 GB», «123 GB» o «350 MB».
 */
export const formatStorage = (bytes: number) => {
  if (bytes >= 1e9) {
    const gb = bytes / 1e9;
    return `${formatNumber(gb, gb >= 100 ? 0 : 1)} GB`;
  }
  return `${formatNumber(Math.max(0, Math.ceil(bytes / 1e6)), 0)} MB`;
};
