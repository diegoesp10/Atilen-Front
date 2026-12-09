import { http, mediaBaseUrl } from './http';
import type {
  BeginVideoUploadRequest,
  ClubClipTicketDto,
  ClubStorageCheckDto,
  ClubStorageReportDto,
  MatchVideoDto,
  TeamStorageDto,
  VideoPart,
  VideoTicketDto,
  VideoUploadDto,
  VideoViewCountDto,
  VideoViewersDto,
} from '@/types/api';

/** Servicio de vídeo (rutas /media): subida, tickets, reproducción, descarga y borrado; la lista de vídeos de un partido la da la API. */
export const videosApi = {
  upload: (squadId: string, matchId: string, file: File, title: string | null, part: VideoPart = 'Full') => {
    const body = new FormData();
    body.append('file', file, file.name);
    body.append('part', part);
    if (title) body.append('title', title);
    return http<MatchVideoDto>(`/media/squads/${squadId}/matches/${matchId}/video`, { method: 'POST', body });
  },
  /** Subida por trozos: beginUpload → uploadVideoChunk (api/videoUpload.ts) en orden → completeUpload. */
  beginUpload: (squadId: string, matchId: string, body: BeginVideoUploadRequest) =>
    http<VideoUploadDto>(`/media/squads/${squadId}/matches/${matchId}/video/uploads`, { method: 'POST', body }),
  uploadSession: (squadId: string, uploadId: string) => http<VideoUploadDto>(`/media/squads/${squadId}/video-uploads/${uploadId}`),
  completeUpload: (squadId: string, uploadId: string) => http<MatchVideoDto>(`/media/squads/${squadId}/video-uploads/${uploadId}/complete`, { method: 'POST' }),
  cancelUpload: (squadId: string, uploadId: string) => http<boolean>(`/media/squads/${squadId}/video-uploads/${uploadId}`, { method: 'DELETE' }),
  /** Espacio de vídeo que le queda al club de la plantilla (para saber antes de subir si el vídeo cabe). */
  squadSpace: (squadId: string) => http<TeamStorageDto>(`/media/squads/${squadId}/video-space`, { silent: true }),
  /** Espacio de vídeo de cada equipo del club con lo que ocupa cada uno y cada vídeo (solo la cuenta del club). */
  clubStorage: () => http<ClubStorageReportDto>('/media/clubs/me/storage'),
  /** Ver un recorte de jugada del espacio del club (lo guardara quien lo guardara): ticket y URL para el reproductor. */
  clubClipTicket: (clipId: string) => http<ClubClipTicketDto>(`/media/clubs/me/storage/clips/${clipId}/ticket`, { method: 'POST', keepCache: true }),
  clubClipStreamUrl: (ticket: ClubClipTicketDto) =>
    `${mediaBaseUrl}/media/clubs/me/storage/clips/${ticket.clipId}/stream?ticket=${encodeURIComponent(ticket.ticket)}`,
  /** Comprueba con el almacén (Cloudflare R2) lo que ocupa de verdad cada equipo del club. */
  checkClubStorage: () => http<ClubStorageCheckDto>('/media/clubs/me/storage/check', { method: 'POST', keepCache: true }),
  ticket: (videoId: string) => http<VideoTicketDto>(`/media/videos/${videoId}/ticket`, { method: 'POST' }),
  /** Ticket para descargar el archivo: solo el club, el cuerpo técnico o un pase con descarga. */
  downloadTicket: (videoId: string) => http<VideoTicketDto>(`/media/videos/${videoId}/download-ticket`, { method: 'POST' }),
  remove: (videoId: string) => http<boolean>(`/media/videos/${videoId}`, { method: 'DELETE' }),
  /**
   * Apunta que quien mira ha visto el vídeo: lo manda el reproductor tras unos segundos reproduciéndolo, con el ticket con
   * el que lo abrió. Va por detrás y no vacía la caché de lecturas (solo cambia el contador).
   */
  recordView: (ticket: VideoTicketDto) =>
    http<VideoViewCountDto>(`/media/videos/${ticket.videoId}/views`, { method: 'POST', body: { ticket: ticket.ticket }, silent: true, keepCache: true }),
  /** Quién ha visto el vídeo: solo quien lo subió y el club del equipo (a los demás, 403). */
  viewers: (videoId: string) => http<VideoViewersDto>(`/media/videos/${videoId}/views`),
  /** URL que se pasa al reproductor (el ticket sustituye al JWT). */
  streamUrl: (ticket: VideoTicketDto) => `${mediaBaseUrl}/media/videos/${ticket.videoId}/stream?ticket=${encodeURIComponent(ticket.ticket)}`,
  downloadUrl: (ticket: VideoTicketDto) => `${mediaBaseUrl}/media/videos/${ticket.videoId}/download?ticket=${encodeURIComponent(ticket.ticket)}`,
};
