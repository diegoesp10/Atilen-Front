import type { Position } from '../api';
import type { AttendanceCountsDto, TrainingAttendanceDto } from './attendance';

// --- Entrenamientos y ejercicios ---

export type TrainingKind = 'Season' | 'Preseason' | 'Recovery' | 'MatchPreparation' | 'Other';
export type ExerciseType = 'Warmup' | 'Technical' | 'Tactical' | 'Physical' | 'Goalkeeping' | 'SetPieces' | 'Game' | 'Cooldown' | 'Other';

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface TrainingKindDto {
  kind: TrainingKind;
  label: string;
  description: string;
}

export interface ExerciseTypeDto {
  type: ExerciseType;
  label: string;
  description: string;
}

export interface TrainingCatalogDto {
  kinds: TrainingKindDto[];
  exerciseTypes: ExerciseTypeDto[];
  minDurationMinutes: number;
  maxDurationMinutes: number;
  maxItems: number;
  /** Sesiones como mucho al crear un entrenamiento con repetición semanal. */
  maxSeriesSessions: number;
}

export interface ExerciseDto {
  id: string;
  name: string;
  type: ExerciseType;
  typeLabel: string;
  durationMinutes: number;
  description: string | null;
  material: string | null;
  updatedAt: string;
}

export interface ExerciseRequest {
  name: string;
  type: ExerciseType;
  durationMinutes: number;
  description: string | null;
  material: string | null;
}

export interface TrainingItemDto {
  id: string;
  order: number;
  /** Ejercicio de la biblioteca del que se copió; null si se escribió suelto o se borró de la biblioteca. */
  exerciseId: string | null;
  name: string;
  type: ExerciseType;
  typeLabel: string;
  durationMinutes: number;
  notes: string | null;
  /** Quién lo hace; vacío = toda la plantilla. */
  positions: Position[];
}

export interface TrainingItemInput {
  exerciseId: string | null;
  name: string;
  type: ExerciseType;
  durationMinutes: number;
  notes: string | null;
  /** Quién lo hace; vacío = toda la plantilla. */
  positions: Position[];
}

export interface TrainingSummaryDto {
  id: string;
  squadId: string;
  /** Las sesiones creadas juntas con repetición semanal comparten seriesId. */
  seriesId: string | null;
  kind: TrainingKind;
  kindLabel: string;
  title: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  location: string | null;
  itemsCount: number;
  plannedMinutes: number;
  started: boolean;
  /** Ya ha acabado: no se cambia; solo se pasa lista. */
  finished: boolean;
  counts: AttendanceCountsDto;
  /** La línea de quien mira, si es un jugador de la plantilla. */
  mine: TrainingAttendanceDto | null;
}

export interface TrainingSessionDto {
  id: string;
  squadId: string;
  seriesId: string | null;
  kind: TrainingKind;
  kindLabel: string;
  title: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  location: string | null;
  notes: string | null;
  /** Minutos que suman los ejercicios preparados. */
  plannedMinutes: number;
  started: boolean;
  /** Ya ha acabado: no se cambia; solo se pasa lista de quién vino y quién faltó. */
  finished: boolean;
  items: TrainingItemDto[];
  /** El cuerpo técnico y el club, toda la plantilla; un jugador, solo su línea (de los demás tiene el resumen de `counts`). */
  attendance: TrainingAttendanceDto[];
  counts: AttendanceCountsDto;
  canEdit: boolean;
  mine: TrainingAttendanceDto | null;
  /** Ve lo del cuerpo técnico (motivos de las faltas): el cuerpo técnico o, solo para consultar, el club. */
  canSupervise?: boolean;
}

export interface TrainingRequest {
  kind: TrainingKind;
  title: string | null;
  startsAt: string;
  durationMinutes: number;
  location: string | null;
  notes: string | null;
  items: TrainingItemInput[];
  /** Solo al crear: días en los que se repite hasta repeatUntil; vacío = una sola sesión. */
  repeatWeekdays: Weekday[];
  repeatUntil: string | null;
}

export interface MyTrainingDto {
  session: TrainingSummaryDto;
  teamName: string;
  squadId: string;
}
