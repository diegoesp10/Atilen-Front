import type { InjuryBriefDto } from './availability';
import type { TrainingKind } from './sessions';

// --- Asistencia a los entrenamientos ---

/** Cuenta con venir, ha avisado de que falta, vino o faltó sin avisar. */
export type AttendanceStatus = 'Expected' | 'WillMiss' | 'Attended' | 'Missed';

export interface TrainingAttendanceDto {
  /** Ficha de la plantilla; null si la línea es de un jugador de prueba. */
  squadPlayerId: string | null;
  /** Jugador de prueba (sin ficha); null si la línea es de un jugador de la plantilla. */
  trialPlayerId: string | null;
  playerName: string;
  shirtNumber: number | null;
  /** Tiene cuenta vinculada: puede avisar de que falta desde la app. */
  linked: boolean;
  /** Viene a prueba, sin ficha en la plantilla. */
  trial: boolean;
  /** Acabada la sesión, lo que fue: Attended (vino) o Missed (faltó). */
  status: AttendanceStatus;
  reason: string | null;
  updatedAt: string;
  /** Faltó habiendo avisado antes (solo en sesiones acabadas). */
  warned: boolean;
  /** Lesionado el día de la sesión: no entrena ni se le pasa lista. */
  injured: boolean;
  /** Por qué (tipo, motivo y fechas); null si no lo está o si quien mira no puede verlo (un compañero). */
  injury: InjuryBriefDto | null;
  /** Causó baja en la plantilla después de esta sesión: su línea es historial. */
  left?: boolean;
  /** Se lesionó en esta sesión: entrenó hasta entonces, así que se le pasa lista como a los demás. */
  injuredHere?: boolean;
  /** La lesión que se hizo aquí; null si no se lesionó en ella o si quien mira no puede verla. */
  hereInjury?: InjuryBriefDto | null;
  /** Cuándo contestó el propio jugador desde la app (voy o no podré ir); null si no ha contestado. Con Expected, ha confirmado que va. */
  respondedAt?: string | null;
}

export interface AttendanceCountsDto {
  expected: number;
  willMiss: number;
  attended: number;
  missed: number;
  /** Lesionados ese día: no cuentan en los demás. */
  injured: number;
  /** Jugadores de la plantilla a los que les toca la sesión, lesionados incluidos (sin los de prueba). */
  players: number;
  /** De la plantilla y sin lesionar, los que han contestado ellos mismos desde la app (voy o no podré ir). */
  answered: number;
  /** De los que han contestado, los que han confirmado que van (o vinieron, acabada la sesión). */
  confirmed: number;
  /** Jugadores de prueba apuntados que cuentan con venir (o vinieron, acabada la sesión). */
  trials: number;
}

/** Una línea por jugador de la plantilla (squadPlayerId) o de prueba (trialPlayerId). */
export interface AttendanceInput {
  squadPlayerId: string | null;
  trialPlayerId: string | null;
  status: AttendanceStatus;
  reason: string | null;
}

/** Entrenamientos de un jugador en un periodo: los que le tocaban, a cuántos vino y los minutos entrenados. */
export interface PlayerTrainingTallyDto {
  squadPlayerId: string;
  playerName: string;
  shirtNumber: number | null;
  /** Sigue en la plantilla. */
  active: boolean;
  sessions: number;
  attended: number;
  missed: number;
  /** De los que faltó, en cuántos avisó antes. */
  warned: number;
  attendedMinutes: number;
  /** 0-100; null si no le tocaba ninguno. */
  attendanceRate: number | null;
  /** Entrenamientos que se perdió por estar lesionado: no cuentan en sessions ni como faltas. */
  injured: number;
  /** Lesiones que tocan el periodo (la más reciente primero). */
  injuries: InjuryBriefDto[] | null;
  /** Lo que fue de cada entrenamiento de `days`, en el mismo orden; null si no le tocaba. */
  outcomes: (TrainingDayOutcome | null)[] | null;
  /** Motivos de sus faltas: id de la sesión → motivo. */
  reasons: Record<string, string> | null;
}

/** Vino, faltó, faltó avisando o estaba lesionado (no cuenta como falta). */
export type TrainingDayOutcome = 'Attended' | 'Missed' | 'Warned' | 'Injured';

export interface TrainingAttendanceDayDto {
  sessionId: string;
  startsAt: string;
  durationMinutes: number;
  kind: TrainingKind;
  kindLabel: string;
  title: string;
}

export interface SquadTrainingAttendanceDto {
  squadId: string;
  from: string | null;
  to: string | null;
  /** Entrenamientos acabados de la plantilla en el periodo y los minutos que suman. */
  sessions: number;
  minutes: number;
  players: PlayerTrainingTallyDto[];
  /** Los entrenamientos acabados del periodo, del más antiguo al más reciente. */
  days: TrainingAttendanceDayDto[] | null;
}

export interface TrainingSeasonOptionDto {
  squadId: string;
  seasonId: string;
  label: string;
  teamName: string;
  startsOn: string;
  endsOn: string;
}

export interface MyTrainingAttendanceDto {
  seasons: TrainingSeasonOptionDto[];
  /** Temporada (plantilla) contada; null = todas. */
  squadId: string | null;
  from: string | null;
  to: string | null;
  sessions: number;
  attended: number;
  missed: number;
  warned: number;
  attendedMinutes: number;
  attendanceRate: number | null;
  /** Entrenamientos que se perdió por estar lesionado. */
  injured: number;
  injuries: InjuryBriefDto[] | null;
}
