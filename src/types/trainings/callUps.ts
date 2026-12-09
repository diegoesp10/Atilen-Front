import type { MatchDto } from '../api';
import type { InjuryBriefDto, SuspensionBriefDto } from './availability';
import type { GroundDto } from './grounds';

// --- Convocatorias ---

export type CallUpStatus = 'Draft' | 'Published';
/** El convocado firma la convocatoria; el que no va se da por enterado. No hay «no puedo» para los partidos. */
export type CallUpResponse = 'Pending' | 'Confirmed' | 'Acknowledged';

export interface CallUpEntryDto {
  id: string;
  squadPlayerId: string;
  playerName: string;
  shirtNumber: number | null;
  linked: boolean;
  called: boolean;
  response: CallUpResponse;
  respondedAt: string | null;
  /** Cuándo le llegó el aviso (un check); null si no se ha enviado o no tiene cuenta. */
  sentAt: string | null;
  /** Cuándo la abrió por primera vez (doble check verde); firmarla también cuenta como vista. */
  seenAt: string | null;
  /** Lesionado el día del partido: no puede ir convocado. */
  injured: boolean;
  /** Por qué; null si no lo está o si quien mira no puede verlo. */
  injury: InjuryBriefDto | null;
  /** Sancionado para este partido (5.ª amarilla o expulsión en uno anterior): no puede ir convocado. */
  suspended: boolean;
  suspension: SuspensionBriefDto | null;
  /** Amarillas del ciclo que lleva al empezar el partido (de 0 a 4): con 4 está apercibido. */
  cycleYellows: number;
  /** Apercibido para este partido: cuatro amarillas del ciclo y ninguna sanción (la misma regla que en la plantilla). */
  warned: boolean;
  /** Causó baja en la plantilla después del partido: la línea es historial. */
  left?: boolean;
}

export interface CallUpCountsDto {
  called: number;
  confirmed: number;
  pending: number;
  acknowledged: number;
  /** Jugadores con cuenta a los que les ha llegado. */
  sent: number;
  /** Jugadores que la han abierto. */
  seen: number;
}

export interface MatchCallUpDto {
  /** null si el cuerpo técnico aún no ha empezado la convocatoria de este partido. */
  id: string | null;
  squadId: string;
  match: MatchDto;
  status: CallUpStatus;
  meetAt: string | null;
  /** Campo de la liga donde se cita; null si no se ha elegido o se ha escrito otro sitio. */
  meetGround: GroundDto | null;
  /** Sitio escrito a mano cuando no es un campo de la liga (obras, campo alternativo…). */
  meetPlace: string | null;
  notes: string | null;
  publishedAt: string | null;
  /** El partido ya ha empezado: se ve pero ya no se cambia ni se contesta. */
  closed: boolean;
  entries: CallUpEntryDto[];
  counts: CallUpCountsDto;
  canEdit: boolean;
  mine: CallUpEntryDto | null;
  /** El campo del partido (el que trae o el habitual del local): el que se propone para la cita. */
  matchGround: GroundDto | null;
  /** A cuántos se convoca (exacto: nunca más; con menos se avisa). null: aún no se ha dicho. */
  size?: number | null;
  /** La plantilla tiene un número fijo: manda ese y no se pregunta. */
  sizeFixed?: boolean;
  /** Sin número todavía: el de la última convocatoria, para proponerlo al preguntar. */
  suggestedSize?: number | null;
  /** Huella de lo que se ve: si la de `callUpStamp` no coincide, alguien ha firmado o algo ha cambiado. */
  stamp: string;
  /** Es el próximo partido del equipo que aún no ha empezado: el de la convocatoria que toca preparar. */
  isNext?: boolean;
  /** Ve lo del cuerpo técnico (borrador, vistos, firmas): el cuerpo técnico o, solo para consultar, el club. Preparar y enviar es canEdit. */
  canSupervise?: boolean;
}

export interface CallUpStampDto {
  stamp: string;
}

export interface CallUpSummaryDto {
  callUpId: string;
  matchId: string;
  status: CallUpStatus;
  publishedAt: string | null;
  counts: CallUpCountsDto;
  mine: CallUpEntryDto | null;
}

export interface CallUpRequest {
  calledSquadPlayerIds: string[];
  meetAt: string | null;
  /** Un campo de la liga (de /grounds); si va, meetPlace se ignora. */
  meetGroundId: string | null;
  meetPlace: string | null;
  notes: string | null;
  /** true publica y avisa a la plantilla; false deja el borrador. */
  publish: boolean;
  /** A cuántos se convoca; con número fijo en la plantilla, manda ese. */
  size?: number | null;
}

export interface MyCallUpDto {
  callUpId: string;
  squadId: string;
  teamName: string;
  match: MatchDto;
  meetAt: string | null;
  meetGround: GroundDto | null;
  meetPlace: string | null;
  notes: string | null;
  publishedAt: string;
  closed: boolean;
  mine: CallUpEntryDto;
}
