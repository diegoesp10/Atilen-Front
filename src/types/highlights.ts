import type { Position } from '@/types/api';

// --- Jugadas destacadas (servicio de vídeo, /media/highlights) ---

/** Tipo de jugada, para filtrarlas y ponerles su icono. */
export type HighlightKind = 'Goal' | 'Shot' | 'Save' | 'Recovery' | 'Pass' | 'Dribble' | 'Defense' | 'Other';

/** Cómo llegó a la biblioteca: cortada viendo el vídeo, guardada desde una acción del Ojeador o mandada por el cuerpo técnico. */
export type HighlightOrigin = 'Manual' | 'Ojeador' | 'Sent';

/** El recorte: en cola, recortándose, listo para verse o fallido (tras agotar los intentos o porque se borró el vídeo). */
export type HighlightClipStatus = 'Pending' | 'Rendering' | 'Ready' | 'Failed';

export interface HighlightPlayerDto {
  squadPlayerId: string;
  name: string;
}

export interface HighlightDto {
  id: string;
  title: string;
  kind: HighlightKind;
  origin: HighlightOrigin;
  /** Quién se la mandó (solo en las mandadas). */
  sentBy: string | null;
  videoId: string;
  matchId: string;
  squadId: string;
  teamId: string;
  teamName: string;
  /** «Local vs Visitante». */
  matchTitle: string;
  kickoffAt: string | null;
  /** Segundos del vídeo del partido, a la décima. */
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  status: HighlightClipStatus;
  height: number | null;
  /** Hay portada (el recorte está listo): GET /media/highlights/{id}/poster con la sesión. */
  hasPoster: boolean;
  players: HighlightPlayerDto[];
  /** Es del cuerpo técnico vigente de la plantilla: se la puede mandar a sus jugadores. */
  canSend: boolean;
  /** Es de un técnico: puede cambiar los protagonistas. */
  canEditPlayers: boolean;
  createdAt: string;
}

export interface HighlightEditorDto {
  /** El cuerpo técnico vigente y los jugadores en activo de la plantilla del vídeo. */
  canCreate: boolean;
  /** Solo el cuerpo técnico elige protagonistas y se la manda a ellos; al jugador, el protagonista es él. */
  canChoosePlayers: boolean;
  minSeconds: number;
  maxSeconds: number;
  /** Cuántas tiene guardadas la cuenta y el máximo. */
  saved: number;
  maxPerAccount: number;
  /** Los jugadores en activo de la plantilla para el cuerpo técnico; al jugador, solo él. */
  players: HighlightRecipientDto[];
}

export interface CreateHighlightRequest {
  startSeconds: number;
  endSeconds: number;
  title: string;
  kind: HighlightKind;
  origin: Extract<HighlightOrigin, 'Manual' | 'Ojeador'>;
  playerIds: string[];
  sendToPlayers: boolean;
}

export interface UpdateHighlightRequest {
  title: string;
  kind: HighlightKind;
  /** null: los protagonistas se quedan como estaban. */
  playerIds: string[] | null;
}

export interface HighlightTicketDto {
  highlightId: string;
  ticket: string;
  expiresAt: string;
}

export interface HighlightRecipientDto {
  squadPlayerId: string;
  name: string;
  position: Position | null;
  hasAccount: boolean;
  /** Ya la tiene en «Mis jugadas». */
  alreadyHas: boolean;
  protagonist: boolean;
}

export interface HighlightRecipientsDto {
  highlightId: string;
  players: HighlightRecipientDto[];
}

export interface HighlightSendResultDto {
  sent: string[];
  skipped: string[];
}
