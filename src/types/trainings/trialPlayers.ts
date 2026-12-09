import type { Position } from '../api';

// --- Jugadores a prueba ---

/** Alguien que viene a entrenar a prueba, sin ficha: se le pasa lista y, si le hacen ficha, pasa a la plantilla. */
export interface TrialPlayerDto {
  id: string;
  fullName: string;
  notes: string | null;
  createdAt: string;
  /** Entrenamientos en los que se le ha apuntado. */
  sessions: number;
  /** Entrenamientos a los que vino. */
  attended: number;
  /** Ficha de la plantilla que se le hizo; null mientras siga a prueba. */
  promotedSquadPlayerId: string | null;
  promotedAt: string | null;
}

export interface TrialPlayerRequest {
  fullName: string;
  notes: string | null;
}

export interface PromoteTrialPlayerRequest {
  position: Position | null;
  shirtNumber: number | null;
}

/** Apuntar a un jugador de prueba a una sesión: uno conocido (trialPlayerId) o uno nuevo por su nombre. */
export interface TrainingTrialPlayerRequest {
  trialPlayerId: string | null;
  fullName: string | null;
  notes: string | null;
}
