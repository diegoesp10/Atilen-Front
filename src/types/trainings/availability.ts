import type { InjuryOccasionDto } from '../api';

// --- Quién no puede entrenar o jugar: lesiones y sanciones ---

/** Lo justo de una lesión para explicar por qué un jugador no entrena o no va convocado. */
export interface InjuryBriefDto {
  id: string;
  type: string;
  typeLabel: string;
  reason: string | null;
  startedOn: string;
  /** Vuelta prevista; null si no se sabe. */
  expectedReturnOn: string | null;
  /** Día del alta; null si sigue lesionado. */
  returnedOn: string | null;
  /** Días de baja contados desde el parte: hasta hoy si sigue lesionado, hasta el alta si ya la tiene. */
  daysOut?: number;
  /** El partido o el entrenamiento en que se lesionó; null si fue en otro sitio o no se sabe. */
  occasion?: InjuryOccasionDto | null;
  /** Dónde fue: «Rodilla izquierda», «Bíceps femoral derecho»; null si no lo dice. */
  location?: string | null;
}

/**
 * Por qué está sancionado: el ciclo de cinco amarillas, una doble amarilla, una roja directa o lo que ha publicado el
 * comité de competición (que manda sobre lo de las tarjetas).
 */
export type SuspensionCause = 'YellowCards' | 'SecondYellow' | 'RedCard' | 'Committee';

export interface SuspensionBriefDto {
  cause: SuspensionCause;
  /** Para leer: «5.ª amarilla en la jornada 7», «Sanción del comité por la jornada 8: agredir a otro (2.º de 4 partidos)»… */
  reason: string;
  fromMatchId: string;
  fromMatchday: number;
  /** De cuántos partidos es la sanción (las de las tarjetas, de uno). */
  matches: number;
  /** Cuál de esos partidos se cumple en este. */
  nth: number;
  /** En una inhabilitación por días del comité (solo al cuerpo técnico), su último día. */
  until?: string | null;
}

export type UnavailabilityKind = 'Suspended' | 'Injured';

export interface UnavailablePlayerDto {
  squadPlayerId: string;
  playerName: string;
  kind: UnavailabilityKind;
  /** Sancionado: el porqué («5.ª amarilla en la jornada 7»…). Lesionado: «Lesionado» y, para quien puede verla, la lesión. */
  reason: string;
}
