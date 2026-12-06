import { http, httpBlob, mediaBaseUrl } from './http';
import type {
  ClubHighlightsDto,
  CreateHighlightRequest,
  HighlightDto,
  HighlightEditorDto,
  HighlightQuotaDto,
  HighlightRecipientsDto,
  HighlightSendResultDto,
  HighlightTicketDto,
  UpdateHighlightRequest,
} from '@/types/highlights';

const one = (highlightId: string, path = '') => `/media/highlights/${highlightId}${path}`;

/**
 * Jugadas destacadas (servicio de vídeo): el cuerpo técnico y los jugadores de la plantilla guardan tramos del vídeo de un
 * partido en su biblioteca; el técnico se las manda a sus jugadores. Cada una se recorta en su propio MP4 en segundos y se
 * ve con un ticket, como los vídeos; la portada se pide con la sesión.
 */
export const highlightsApi = {
  /** Si la cuenta puede guardar jugadas de ese vídeo, los límites y los protagonistas posibles. */
  editor: (videoId: string) => http<HighlightEditorDto>(`/media/videos/${videoId}/highlight-editor`, { silent: true }),
  create: (videoId: string, body: CreateHighlightRequest) => http<HighlightDto>(`/media/videos/${videoId}/highlights`, { method: 'POST', body }),
  /** silent: la recarga mientras alguna se está recortando, sin encender la barra de carga. */
  mine: (silent = false) => http<HighlightDto[]>('/media/highlights', { silent }),
  /** Cuántas tiene, cuántas le cubre su club y si puede guardar otra. */
  quota: (silent = false) => http<HighlightQuotaDto>('/media/highlights/quota', { silent }),
  /** Al club: las jugadas de sus jugadores recortadas de sus vídeos, con las que les cubre a cada uno. */
  club: () => http<ClubHighlightsDto>('/media/clubs/me/highlights'),
  update: (highlightId: string, body: UpdateHighlightRequest) => http<HighlightDto>(one(highlightId), { method: 'PUT', body }),
  remove: (highlightId: string) => http<boolean>(one(highlightId), { method: 'DELETE' }),
  recipients: (highlightId: string) => http<HighlightRecipientsDto>(one(highlightId, '/recipients')),
  send: (highlightId: string, squadPlayerIds: string[]) =>
    http<HighlightSendResultDto>(one(highlightId, '/send'), { method: 'POST', body: { squadPlayerIds } }),
  ticket: (highlightId: string) => http<HighlightTicketDto>(one(highlightId, '/ticket'), { method: 'POST', keepCache: true }),
  /** URL que se pasa al reproductor (el ticket sustituye al JWT). */
  streamUrl: (ticket: HighlightTicketDto) => `${mediaBaseUrl}${one(ticket.highlightId, '/stream')}?ticket=${encodeURIComponent(ticket.ticket)}`,
  /** La portada (JPEG pequeño) con la sesión: un <img> no puede mandar el token. */
  poster: (highlightId: string) => httpBlob(one(highlightId, '/poster')),
};
