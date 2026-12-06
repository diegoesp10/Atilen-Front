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
  /**
   * Club que la cubre (cuenta en su espacio y, en las de un jugador, en las que el club le cubre). null si la cubre la
   * licencia del jugador o, después de dejar el club, ninguno.
   */
  coveredBy: string | null;
  createdAt: string;
}

/** Cuántas jugadas tiene la cuenta, cuántas le cubre su club y si puede guardar otra. */
export interface HighlightQuotaDto {
  saved: number;
  /** El máximo por cuenta: el cuerpo técnico, o el jugador con su licencia. */
  max: number;
  /** Club que le cubre las jugadas (el de su plantilla); null sin club o sin licencia de club vigente. */
  clubName: string | null;
  /** Las que el club le cubre a la vez al jugador; null al cuerpo técnico (se las cubre todas hasta max) y sin club. */
  clubIncluded: number | null;
  /** Cuántas de las suyas cubre ahora el club. */
  clubUsed: number;
  /** Tiene su licencia individual en vigor (prueba o pagada): pasa de las que cubre el club, hasta max. */
  ownLicense: boolean;
  canSave: boolean;
}

export interface HighlightEditorDto {
  /** El cuerpo técnico vigente y los jugadores en activo de la plantilla del vídeo. */
  canCreate: boolean;
  /** Solo el cuerpo técnico elige protagonistas y se la manda a ellos; al jugador, el protagonista es él. */
  canChoosePlayers: boolean;
  minSeconds: number;
  maxSeconds: number;
  /** Las que tiene, las que le cubre el club del vídeo y si puede guardar otra. */
  quota: HighlightQuotaDto;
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
  /** Le queda sitio: su club le cubre alguna más o tiene su licencia (sin llegar al máximo por cuenta). */
  hasRoom: boolean;
}

export interface HighlightRecipientsDto {
  highlightId: string;
  players: HighlightRecipientDto[];
}

export interface HighlightSendResultDto {
  sent: string[];
  skipped: string[];
}

// --- Jugadas de los jugadores, para el club (/media/clubs/me/highlights) ---

export interface ClubHighlightPlayerDto {
  playerId: string;
  name: string;
  position: Position | null;
  /** Sigue en algún equipo del club. Si no, sus jugadas ya no le cuentan al club: pasaron a su cuenta al irse. */
  inClub: boolean;
  /** Las suyas que cubre ahora el club (de las perPlayer que le cubre a la vez). */
  covered: number;
  /** Sus jugadas recortadas de vídeos del club, de la más nueva a la más antigua; también las que cubre su licencia. */
  highlights: HighlightDto[];
}

export interface ClubHighlightTeamDto {
  teamId: string;
  teamName: string;
  players: ClubHighlightPlayerDto[];
}

export interface ClubHighlightsDto {
  /** Jugadas que la licencia del club cubre a cada jugador a la vez. */
  perPlayer: number;
  /** Las que cubre ahora el club entre todos sus jugadores. */
  covered: number;
  teams: ClubHighlightTeamDto[];
  /** Jugadores que ya no están en el club y siguen teniendo jugadas de sus vídeos: ya no le cuentan. */
  former: ClubHighlightPlayerDto[];
}
