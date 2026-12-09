import type { MatchDto } from '../api';
import type { UnavailablePlayerDto } from './availability';
import type { CallUpSummaryDto } from './callUps';
import type { TrainingSummaryDto } from './sessions';

// --- Agenda de la plantilla: entrenamientos y partidos ---

/**
 * Lo que hay en la agenda de la plantilla: la citación a un entrenamiento (va toda la plantilla; el jugador solo avisa si
 * falta) o un partido, con su convocatoria (va quien convoca el cuerpo técnico; el jugador la firma).
 */
export type SquadEventKind = 'Training' | 'Match';

/** Un día del calendario de la plantilla: un entrenamiento o un partido. */
export interface SquadAgendaItemDto {
  kind: SquadEventKind;
  startsAt: string;
  /** Ya realizado: el entrenamiento ha terminado o el partido ya se ha jugado. */
  done: boolean;
  /** Solo en Training. */
  training: TrainingSummaryDto | null;
  /** Solo en Match. */
  match: MatchDto | null;
  /** Solo en Match: estado de la convocatoria; null si no hay (o es un borrador que quien mira no ve). */
  callUp: CallUpSummaryDto | null;
  /** Solo en Match y mientras no se ha jugado: quién no puede jugar (sancionados y lesionados), haya convocatoria o no. */
  unavailable?: UnavailablePlayerDto[] | null;
  /** Solo en Match: es el próximo partido del equipo que aún no ha empezado, el de la convocatoria que toca preparar. */
  isNext?: boolean;
}
